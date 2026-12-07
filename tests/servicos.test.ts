import { describe, expect, it } from "vitest";
import { gerarEncontros } from "@/lib/business-rules";
import { diaLocal } from "@/lib/dates";
import { turmaParaInput } from "@/lib/painel";
import { ALUNO_DEMO } from "@/lib/server/demo-seed";
import { ErroDeNegocio } from "@/lib/server/http";
import { MemoryRepo } from "@/lib/server/memory-repo";
import {
  atualizarInscricao,
  atualizarTurma,
  cadastrarAluno,
  criarTurma,
  emitirCertificado,
  excluirTurma,
  importarAlunos,
  inscreverPelaEquipe,
} from "@/lib/server/services-equipe";
import { arquivoDoCertificado, consultarPorCpf, inscreverPeloSite, listarTurmasPublicas } from "@/lib/server/services-publico";
import { verificarTokenAluno } from "@/lib/server/student-token";
import type { EstadoMemoria } from "@/lib/server/memory-repo";
import { HOJE, PDF_BASE64, SEGREDO, estadoDeTeste, inscricaoDe, pessoa, turmaDe } from "./apoio/dados";

function novoRepo(preparar?: (estado: EstadoMemoria) => void) {
  const estado = estadoDeTeste();
  preparar?.(estado);
  return { estado, repo: new MemoryRepo(estado) };
}

/** Confere que a promessa falhou com o erro esperado para o usuário. */
async function falhaCom(promessa: Promise<unknown>, status: number, mensagem?: string | RegExp) {
  const erro = await promessa.then(
    () => null,
    (e: unknown) => e,
  );
  expect(erro).toBeInstanceOf(ErroDeNegocio);
  expect((erro as ErroDeNegocio).status).toBe(status);
  if (mensagem) expect((erro as ErroDeNegocio).message).toMatch(mensagem);
}

describe("turmas no site", () => {
  it("mostra só as turmas publicadas e abertas, da mais próxima para a mais distante", async () => {
    const { repo } = novoRepo();
    const lista = await listarTurmasPublicas(repo, HOJE);
    expect(lista.map((t) => t.id)).toEqual(["demo-horta", "demo-nr31", "demo-ordenha", "demo-conservas"]);
    expect(lista.find((t) => t.id === "demo-horta")?.vagasRestantes).toBe(11);
    expect(lista.find((t) => t.id === "demo-nr31")?.vagasRestantes).toBe(0);
  });

  it("não expõe dados de alunos nem o link do grupo", async () => {
    const { repo } = novoRepo();
    const texto = JSON.stringify(await listarTurmasPublicas(repo, HOJE));
    expect(texto).not.toMatch(/\d{3}\.\d{3}\.\d{3}-\d{2}/);
    expect(texto).not.toContain("chat.whatsapp.com");
    expect(texto).not.toContain("Maria Aparecida");
  });
});

describe("inscrição pelo site, sem login", () => {
  it("turma que o sindicato confirma: inscrição fica pendente e o celular recebe o acesso", async () => {
    const { repo } = novoRepo();
    const r = await inscreverPeloSite(repo, { ...pessoa("111444777"), turmaId: "demo-horta" }, SEGREDO, HOJE);
    if (!r.ok) throw new Error(r.mensagem);
    expect(r).toMatchObject({ status: "pendente", titulo: "Inscrição recebida", primeiroNome: "Pessoa" });
    expect(r.turma.vagasRestantes).toBe(10);

    const alunoId = verificarTokenAluno(r.token, SEGREDO);
    expect(alunoId).not.toBeNull();
    const aluno = await repo.getAluno(alunoId!);
    expect(aluno).toMatchObject({
      nome: "Pessoa de Teste da Silva",
      dataNascimento: "1980-05-10",
      telefone: "(12) 99999-0000",
      categoria: "produtor",
    });
    expect(aluno?.consentimento?.aceitoEm).toBe(HOJE.toISOString());
  });

  it("turma com confirmação automática já garante a vaga; turma cheia vai para a lista de espera", async () => {
    const { repo } = novoRepo();
    const ordenha = await inscreverPeloSite(repo, { ...pessoa("111444777"), turmaId: "demo-ordenha" }, SEGREDO, HOJE);
    expect(ordenha).toMatchObject({ ok: true, status: "confirmada", titulo: "Vaga confirmada" });
    const nr31 = await inscreverPeloSite(repo, { ...pessoa("222555888"), turmaId: "demo-nr31" }, SEGREDO, HOJE);
    expect(nr31).toMatchObject({ ok: true, status: "lista_espera", titulo: "Inscrição na lista de espera" });
  });

  it("quem já tem cadastro entra com o mesmo cadastro", async () => {
    const { repo } = novoRepo();
    const r = await inscreverPeloSite(
      repo,
      { ...pessoa("123456789", { nome: "Maria Aparecida dos Santos", dataNascimento: ALUNO_DEMO.dataNascimento }), turmaId: "demo-conservas" },
      SEGREDO,
      HOJE,
    );
    if (!r.ok) throw new Error(r.mensagem);
    expect(verificarTokenAluno(r.token, SEGREDO)).toBe("demo-aluno-maria");
    expect(await repo.listAlunos()).toHaveLength(9);
  });

  it("não aceita o mesmo CPF duas vezes no curso nem data de nascimento diferente", async () => {
    const { repo } = novoRepo();
    const dados = { ...pessoa("111444777"), turmaId: "demo-horta" };
    expect((await inscreverPeloSite(repo, dados, SEGREDO, HOJE)).ok).toBe(true);
    expect(await inscreverPeloSite(repo, dados, SEGREDO, HOJE)).toEqual({
      ok: false,
      titulo: "Inscrição não permitida",
      mensagem: "Este CPF já possui inscrição neste curso.",
    });
    const outraData = await inscreverPeloSite(repo, { ...dados, dataNascimento: "11/05/1980", turmaId: "demo-ordenha" }, SEGREDO, HOJE);
    expect(outraData).toMatchObject({ ok: false, titulo: "Dados não conferem" });
  });

  it("duas pessoas ao mesmo tempo pela última vaga: uma fica com a vaga, a outra vai para a espera", async () => {
    const { repo } = novoRepo((estado) => {
      inscricaoDe(estado, "demo-nr31", "Pedro Henrique Gomes").status = "desistente";
    });
    const resultados = await Promise.all([
      inscreverPeloSite(repo, { ...pessoa("111444777"), turmaId: "demo-nr31" }, SEGREDO, HOJE),
      inscreverPeloSite(repo, { ...pessoa("222555888"), turmaId: "demo-nr31" }, SEGREDO, HOJE),
    ]);
    expect(resultados.map((r) => (r.ok ? r.status : r.titulo)).sort()).toEqual(["lista_espera", "pendente"]);
  });

  it("aponta cada campo com problema, numa linguagem simples", async () => {
    const { repo } = novoRepo();
    const r = await inscreverPeloSite(
      repo,
      { nome: "Ma", cpf: "123", dataNascimento: "31/02/1990", telefone: "1234", categoria: "outro", municipio: " ", turmaId: "demo-horta" },
      SEGREDO,
      HOJE,
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.erros?.map((e) => e.campo)).toEqual(["nome", "cpf", "dataNascimento", "telefone", "categoria", "municipio", "aceitePrivacidade"]);
    expect(r.erros?.find((e) => e.campo === "cpf")?.mensagem).toBe("CPF inválido. Verifique os 11 dígitos.");
  });

  it("robô que preenche o campo escondido não cria cadastro", async () => {
    const { repo } = novoRepo();
    const r = await inscreverPeloSite(repo, { ...pessoa("111444777"), turmaId: "demo-horta", site: "http://spam.example" }, SEGREDO, HOJE);
    expect(r).toMatchObject({ ok: false, titulo: "Não foi possível enviar" });
    expect(await repo.listAlunos()).toHaveLength(9);
  });

  it("recusa turma escondida, inexistente ou encerrada", async () => {
    const { repo } = novoRepo((estado) => {
      turmaDe(estado, "demo-horta").status = "cancelada";
    });
    for (const turmaId of ["demo-apicultura", "nao-existe"]) {
      expect(await inscreverPeloSite(repo, { ...pessoa("111444777"), turmaId }, SEGREDO, HOJE)).toMatchObject({
        ok: false,
        titulo: "Turma não encontrada",
      });
    }
    expect(await inscreverPeloSite(repo, { ...pessoa("111444777"), turmaId: "demo-horta" }, SEGREDO, HOJE)).toMatchObject({
      ok: false,
      titulo: "Inscrições encerradas",
    });
  });
});

describe("consulta com CPF e data de nascimento", () => {
  it("devolve as inscrições e o acesso do celular", async () => {
    const { repo } = novoRepo();
    const r = await consultarPorCpf(repo, ALUNO_DEMO, SEGREDO, HOJE);
    if (!r.ok) throw new Error(r.mensagem);
    expect(verificarTokenAluno(r.token, SEGREDO)).toBe("demo-aluno-maria");
    expect(r.aluno.primeiroNome).toBe("Maria");
    expect(r.aluno.inscricoes.map((i) => i.turmaId)).toEqual(["demo-horta", "demo-ordenha"]);
    // O link do grupo só aparece para quem tem a vaga confirmada.
    expect(r.aluno.inscricoes.find((i) => i.turmaId === "demo-horta")?.grupoWhatsapp).toBeNull();
  });

  it("mesma resposta para CPF que não existe e data que não confere", async () => {
    const { repo } = novoRepo();
    const errada = await consultarPorCpf(repo, { ...ALUNO_DEMO, dataNascimento: "16/03/1972" }, SEGREDO, HOJE);
    const inexistente = await consultarPorCpf(repo, { cpf: "529.982.247-25", dataNascimento: "15/03/1972" }, SEGREDO, HOJE);
    expect(errada.ok).toBe(false);
    expect(errada).toEqual(inexistente);
    expect(await consultarPorCpf(repo, { cpf: "111", dataNascimento: "15/03/1972" }, SEGREDO, HOJE)).toEqual({
      ok: false,
      mensagem: "Verifique o CPF e a data de nascimento.",
    });
  });

  it("cadastro feito pela equipe sem data de nascimento não abre a consulta", async () => {
    const { repo } = novoRepo();
    await cadastrarAluno(repo, pessoa("111444777", { dataNascimento: "" }), HOJE);
    const r = await consultarPorCpf(repo, { cpf: pessoa("111444777").cpf, dataNascimento: "10/05/1980" }, SEGREDO, HOJE);
    expect(r.ok).toBe(false);
  });

  it("certificado só é entregue para o próprio aluno", async () => {
    const { repo } = novoRepo();
    expect(await arquivoDoCertificado(repo, "demo-cert-1", "demo-aluno-maria")).toBeNull();
    const doAntonio = await arquivoDoCertificado(repo, "demo-cert-1", "demo-aluno-antonio");
    expect(doAntonio?.mime).toBe("text/html; charset=utf-8");
    expect(String(doAntonio?.conteudo)).toContain("Antônio Ribeiro da Silva");
  });
});

describe("frequência e aprovação lançadas pela equipe", () => {
  it("100% de presença com aprovação do instrutor deixa apto ao certificado", async () => {
    const { estado, repo } = novoRepo();
    const luciana = inscricaoDe(estado, "demo-apicultura", "Luciana Moraes");
    const dias = turmaDe(estado, "demo-apicultura").encontros.map((e) => diaLocal(e.data));
    const presencas = dias.map((d) => ({ encontroData: d, primeiroPeriodo: true, segundoPeriodo: true }));

    const apta = await atualizarInscricao(repo, luciana.id, { presencas, aprovadoInstrutor: true });
    expect(apta).toMatchObject({ percentualFrequencia: 100, aprovadoInstrutor: true, aptoCertificado: true });

    const evadida = await atualizarInscricao(repo, luciana.id, { evadido: true });
    expect(evadida).toMatchObject({ evadido: true, aprovadoInstrutor: false, aptoCertificado: false });
  });

  it("confirmar a vaga libera o grupo da turma", async () => {
    const { estado, repo } = novoRepo();
    const maria = inscricaoDe(estado, "demo-horta", "Maria Aparecida dos Santos");
    expect(await atualizarInscricao(repo, maria.id, { status: "confirmada" })).toMatchObject({ status: "confirmada", grupoLiberado: true });
  });

  it("recusa dia que não é da turma, situação inválida e inscrição inexistente", async () => {
    const { estado, repo } = novoRepo();
    const luciana = inscricaoDe(estado, "demo-apicultura", "Luciana Moraes");
    await falhaCom(
      atualizarInscricao(repo, luciana.id, { presencas: [{ encontroData: "2020-01-01", primeiroPeriodo: true }] }),
      400,
      "A lista de presença tem um dia que não é desta turma.",
    );
    await falhaCom(atualizarInscricao(repo, luciana.id, { status: "aprovadissima" }), 400, "Situação inválida.");
    await falhaCom(atualizarInscricao(repo, "nao-existe", { evadido: true }), 404);
  });

  it("mudar os dias da turma recalcula a frequência de quem já tem presença", async () => {
    const { estado, repo } = novoRepo();
    const apicultura = turmaDe(estado, "demo-apicultura");
    await atualizarTurma(repo, apicultura.id, turmaParaInput(apicultura, { encontros: apicultura.encontros.slice(0, 1) }));
    const luciana = (await repo.listInscricoesByTurma(apicultura.id)).find((i) => i.alunoNome === "Luciana Moraes");
    expect(luciana?.percentualFrequencia).toBe(100);
  });
});

describe("certificados", () => {
  it("só emite para quem está apto", async () => {
    const { estado, repo } = novoRepo();
    const sebastiao = inscricaoDe(estado, "demo-motosserra", "Sebastião Alves");
    await falhaCom(emitirCertificado(repo, { inscricaoId: sebastiao.id }), 409, /100% de presença/);
  });

  it("emitir conclui o curso e guarda o arquivo enviado", async () => {
    const { estado, repo } = novoRepo();
    const pedro = inscricaoDe(estado, "demo-motosserra", "Pedro Henrique Gomes");
    const cert = await emitirCertificado(repo, {
      inscricaoId: pedro.id,
      arquivo: { nome: "certificado pedro.pdf", mime: "application/pdf", base64: `data:application/pdf;base64,${PDF_BASE64}` },
    });
    expect(cert.codigo).toMatch(/^SJC-\d{4}-OPE-\d{4}$/);
    expect(cert.arquivoId).not.toBeNull();
    const arquivo = await repo.getArquivo(cert.arquivoId!);
    expect(arquivo).toMatchObject({ nome: "certificado pedro.pdf", mime: "application/pdf", base64: PDF_BASE64 });

    const depois = (await repo.listInscricoesByTurma("demo-motosserra")).find((i) => i.id === pedro.id);
    expect(depois).toMatchObject({ status: "concluida", certificadoEmitido: true, certificadoCodigoValidacao: cert.codigo });
    const aluno = await repo.getAluno(pedro.alunoId);
    expect(aluno?.cursosConcluidos).toContain(turmaDe(estado, "demo-motosserra").cursoId);
  });

  it("recusa arquivo que não é PDF, PNG ou JPG de verdade", async () => {
    const { estado, repo } = novoRepo();
    const pedro = inscricaoDe(estado, "demo-motosserra", "Pedro Henrique Gomes");
    const comArquivo = (mime: string, conteudo: Buffer) => ({ inscricaoId: pedro.id, arquivo: { nome: "x.pdf", mime, base64: conteudo.toString("base64") } });

    await falhaCom(emitirCertificado(repo, comArquivo("application/pdf", Buffer.from("<html><script>alert(1)</script></html>"))), 400, /PDF, PNG ou JPG válido/);
    await falhaCom(emitirCertificado(repo, comArquivo("text/html", Buffer.from("<html></html>"))), 400, "Envie o certificado em PDF, PNG ou JPG.");
    await falhaCom(emitirCertificado(repo, comArquivo("toString", Buffer.from("%PDF-1.4"))), 400, "Envie o certificado em PDF, PNG ou JPG.");
    await falhaCom(emitirCertificado(repo, comArquivo("application/pdf", Buffer.alloc(0))), 400, "O arquivo está vazio.");
    const grande = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(701 * 1024)]);
    await falhaCom(emitirCertificado(repo, comArquivo("application/pdf", grande)), 400, /700 KB/);
    // Nada foi gravado nas tentativas recusadas.
    expect((await repo.listInscricoesByTurma("demo-motosserra")).find((i) => i.id === pedro.id)?.certificadoEmitido).toBe(false);
  });
});

describe("cadastro de turmas e alunos pela equipe", () => {
  const novaTurma = {
    cursoNome: "Inseminação artificial em bovinos",
    local: "Sede do Sindicato Rural",
    capacidade: 12,
    encontros: gerarEncontros({ inicio: "2027-02-01", quantidade: 2, pularFimDeSemana: true, horarioManha: "08:00-12:00", horarioTarde: "13:00-17:00" }),
  };

  it("cria turma com carga horária somada dos dias", async () => {
    const { repo } = novoRepo();
    const turma = await criarTurma(repo, novaTurma);
    expect(turma).toMatchObject({ cursoId: "inseminacao-artificial-em-bovinos", cargaHoraria: 16, status: "mobilizacao", publicadaNoPortal: true });
    expect(await repo.getTurma(turma.id)).not.toBeNull();
  });

  it("recusa dia repetido e horário inválido", async () => {
    const { repo } = novoRepo();
    const repetido = { ...novaTurma, encontros: [novaTurma.encontros[0], novaTurma.encontros[0]] };
    await falhaCom(criarTurma(repo, repetido), 400, "Há dois dias de aula com a mesma data.");
    const horario = { ...novaTurma, encontros: [{ ...novaTurma.encontros[0], horarioManha: "8 às 12" }] };
    await falhaCom(criarTurma(repo, horario), 400, /horário inválido/);
  });

  it("não apaga turma com inscrições (para não perder o histórico)", async () => {
    const { repo } = novoRepo();
    await falhaCom(excluirTurma(repo, "demo-horta"), 409, /mude a situação para Cancelada/);
    await excluirTurma(repo, "demo-conservas");
    expect(await repo.getTurma("demo-conservas")).toBeNull();
  });

  it("inscrição pelo balcão exige a autorização do aluno", async () => {
    const { repo } = novoRepo();
    await falhaCom(inscreverPelaEquipe(repo, { ...pessoa("111444777"), turmaId: "demo-horta" }, HOJE), 400, /autorizou/);
    const r = await inscreverPelaEquipe(repo, { ...pessoa("111444777"), turmaId: "demo-horta", autorizacaoAluno: true }, HOJE);
    expect(r.inscricao).toMatchObject({ status: "pendente", origem: "sindicato" });
  });

  it("não cadastra o mesmo CPF duas vezes", async () => {
    const { repo } = novoRepo();
    await falhaCom(cadastrarAluno(repo, pessoa("123456789"), HOJE), 409, /Maria Aparecida dos Santos/);
  });

  it("importa a planilha: cria os novos, ignora CPF repetido e explica as linhas com erro", async () => {
    const { repo } = novoRepo();
    const r = await importarAlunos(
      repo,
      {
        alunos: [
          pessoa("111444777", { nome: "Nova Pessoa Um" }),
          pessoa("111444777", { nome: "Repetida na Planilha" }),
          pessoa("123456789", { nome: "Maria Aparecida dos Santos" }),
          { nome: "Sem Cpf Valido", cpf: "123", telefone: "(12) 99999-0000", categoria: "produtor", municipio: "São José dos Campos" },
        ],
      },
      HOJE,
    );
    expect(r).toEqual({ criados: 1, ignorados: 2, invalidos: [{ linha: 5, motivo: "CPF inválido. Verifique os 11 dígitos." }] });
    expect(await repo.listAlunos()).toHaveLength(10);
  });
});
