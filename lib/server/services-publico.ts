import "server-only";
import type {
  ConsultaAluno,
  InscricaoDoAluno,
  ResultadoConsulta,
  ResultadoInscricao,
  TurmaPublica,
} from "@/lib/api-types";
import {
  STATUS_INSCRICAO_ATIVA,
  motivoBloqueioInscricao,
  prioridadePorCategoria,
  primeiroDia,
  statusInicialInscricao,
  turmaAceitaInscricao,
  turmaTemVaga,
} from "@/lib/business-rules";
import { gerarCertificadoHTML } from "@/lib/certificado-html";
import { primeiroNome } from "@/lib/format";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy";
import type { Aluno, Inscricao, InscricaoStatus, Turma } from "@/lib/types";
import { cpfValido, parseDataNascimento, somenteDigitos } from "@/lib/validation";
import { SINDICATO_ID } from "./config";
import { ErroDeNegocio } from "./http";
import type { Repo } from "./repo";
import { idDoAluno, novoId, paraTurmaPublica, validarDadosAluno } from "./services-comum";
import { assinarTokenAluno } from "./student-token";

function porInicio(a: TurmaPublica, b: TurmaPublica) {
  const da = a.encontros[0]?.data ?? "9999";
  const db = b.encontros[0]?.data ?? "9999";
  return da.localeCompare(db);
}

/** Turmas abertas para inscrição (só dados públicos). */
export async function listarTurmasPublicas(repo: Repo, hoje = new Date()): Promise<TurmaPublica[]> {
  const abertas = (await repo.listTurmas()).filter((t) => turmaAceitaInscricao(t, hoje));
  const lista = await Promise.all(
    abertas.map(async (t) => paraTurmaPublica(t, await repo.listInscricoesByTurma(t.id), hoje)),
  );
  return lista.sort(porInicio);
}

export async function obterTurmaPublica(repo: Repo, id: string, hoje = new Date()): Promise<TurmaPublica | null> {
  const turma = await repo.getTurma(id);
  if (!turma || !turma.publicadaNoPortal) return null;
  return paraTurmaPublica(turma, await repo.listInscricoesByTurma(id), hoje);
}

/** Mantém o telefone numa linha só: troca o espaço por um não separável e impede a quebra no hífen. */
function semQuebra(telefone: string): string {
  return telefone.replace(/ /g, "\u00a0").replace(/-/g, "\u2060-\u2060");
}

function mensagemDoStatus(status: InscricaoStatus, turma: Turma, telefone: string) {
  if (status === "confirmada") {
    return {
      titulo: "Vaga confirmada",
      mensagem: `Sua vaga no curso “${turma.cursoNome}” está confirmada. As orientações da turma serão enviadas pelo WhatsApp ${semQuebra(telefone)}.`,
    };
  }
  if (status === "lista_espera") {
    return {
      titulo: "Inscrição na lista de espera",
      mensagem: `As vagas do curso “${turma.cursoNome}” estão preenchidas. Em caso de desistência, o Sindicato Rural entrará em contato pelo WhatsApp ${semQuebra(telefone)}.`,
    };
  }
  return {
    titulo: "Inscrição recebida",
    mensagem: `Sua inscrição no curso “${turma.cursoNome}” foi registrada e está em análise. A confirmação da vaga será enviada pelo WhatsApp ${semQuebra(telefone)}.`,
  };
}

/** Inscrição pelo site, sem login. */
export async function inscreverPeloSite(
  repo: Repo,
  corpo: unknown,
  segredo: string,
  hoje = new Date(),
): Promise<ResultadoInscricao> {
  const entrada = (corpo && typeof corpo === "object" ? corpo : {}) as Record<string, unknown>;

  // Campo escondido: pessoas não preenchem, robôs sim.
  if (typeof entrada.site === "string" && entrada.site.trim() !== "") {
    return {
      ok: false,
      titulo: "Não foi possível enviar",
      mensagem: "Tente novamente ou entre em contato com o Sindicato Rural pelo WhatsApp.",
    };
  }

  const validacao = validarDadosAluno(entrada, { nascimentoObrigatorio: true, hoje });
  const erros = [...validacao.erros];
  if (entrada.aceitePrivacidade !== true) {
    erros.push({ campo: "aceitePrivacidade", mensagem: "Para concluir a inscrição, é necessário aceitar a Política de Privacidade." });
  }
  const turmaId = typeof entrada.turmaId === "string" ? entrada.turmaId : "";
  if (!turmaId) erros.push({ campo: "geral", mensagem: "Selecione uma turma." });

  if (erros.length > 0 || !validacao.dados) {
    return { ok: false, titulo: "Verifique os dados", mensagem: "Há campos que precisam ser corrigidos.", erros };
  }
  const dados = validacao.dados;
  const agora = hoje.toISOString();

  try {
    const r = await repo.transaction(async (tx) => {
      const turma = await tx.getTurma(turmaId);
      if (!turma || !turma.publicadaNoPortal) {
        throw new ErroDeNegocio(404, "Turma não encontrada", "Esta turma não está mais disponível. Consulte os demais cursos com inscrições abertas.");
      }
      if (!turmaAceitaInscricao(turma, hoje)) {
        throw new ErroDeNegocio(409, "Inscrições encerradas", "O período de inscrições desta turma foi encerrado. Para mais informações, entre em contato com o Sindicato Rural.");
      }

      const existente = await tx.findAlunoByCpf(dados.cpfDigits);
      if (existente && existente.dataNascimento && existente.dataNascimento !== dados.dataNascimento) {
        throw new ErroDeNegocio(
          409,
          "Dados não conferem",
          "Este CPF já está cadastrado com outra data de nascimento. Entre em contato com o Sindicato Rural para regularizar o cadastro.",
        );
      }

      const doCpf = await tx.listInscricoesByCpf(dados.cpfDigits);
      const doAlunoExistente = existente ? await tx.listInscricoesByAluno(existente.id) : [];
      const inscricoesDoAluno = [...new Map([...doCpf, ...doAlunoExistente].map((i) => [i.id, i])).values()];
      const turmasRelacionadas = await tx.getTurmas(inscricoesDoAluno.map((i) => i.turmaId));
      const daTurma = await tx.listInscricoesByTurma(turma.id);

      const aluno: Aluno = existente
        ? {
            ...existente,
            nome: dados.nome,
            dataNascimento: dados.dataNascimento,
            telefone: dados.telefone,
            categoria: dados.categoria,
            municipio: dados.municipio,
            consentimento: { versao: PRIVACY_POLICY_VERSION, aceitoEm: agora },
            updatedAt: agora,
          }
        : {
            id: idDoAluno(dados.cpfDigits),
            sindicatoId: SINDICATO_ID,
            nome: dados.nome,
            cpf: dados.cpf,
            dataNascimento: dados.dataNascimento,
            telefone: dados.telefone,
            email: null,
            categoria: dados.categoria,
            municipio: dados.municipio,
            propriedade: null,
            atividadePrincipal: null,
            associado: false,
            cursosConcluidos: [],
            consentimento: { versao: PRIVACY_POLICY_VERSION, aceitoEm: agora },
            createdAt: agora,
            updatedAt: agora,
          };

      const bloqueio = motivoBloqueioInscricao(aluno, turma, inscricoesDoAluno, turmasRelacionadas);
      if (bloqueio) throw new ErroDeNegocio(409, "Inscrição não permitida", bloqueio);

      const status = statusInicialInscricao(turma, turmaTemVaga(turma, daTurma));
      const inscricao: Inscricao = {
        id: novoId("insc"),
        sindicatoId: SINDICATO_ID,
        turmaId: turma.id,
        cursoId: turma.cursoId,
        alunoId: aluno.id,
        alunoNome: aluno.nome,
        cpfSnapshot: aluno.cpf,
        telefoneSnapshot: aluno.telefone,
        categoriaSnapshot: aluno.categoria,
        prioridade: prioridadePorCategoria(aluno.categoria),
        status,
        origem: "site",
        grupoLiberado: status === "confirmada",
        documentacaoOk: false,
        dataInscricao: agora,
        presencas: [],
        percentualFrequencia: 0,
        evadido: false,
        aprovadoInstrutor: false,
        aptoCertificado: false,
        certificadoEmitido: false,
        certificadoId: null,
        certificadoCodigoValidacao: null,
        observacao: null,
        updatedAt: agora,
      };

      tx.putAluno(aluno);
      tx.putInscricao(inscricao);
      return { aluno, turma, inscricao, daTurma: [...daTurma, inscricao] };
    });

    const texto = mensagemDoStatus(r.inscricao.status, r.turma, r.aluno.telefone);
    return {
      ok: true,
      status: r.inscricao.status,
      ...texto,
      token: assinarTokenAluno(r.aluno.id, segredo),
      primeiroNome: primeiroNome(r.aluno.nome),
      turma: paraTurmaPublica(r.turma, r.daTurma, hoje),
    };
  } catch (erro) {
    if (erro instanceof ErroDeNegocio) return { ok: false, titulo: erro.titulo, mensagem: erro.message };
    throw erro;
  }
}

const NAO_ENCONTRADO =
  "Nenhuma inscrição foi localizada com o CPF e a data de nascimento informados. Verifique os dados ou entre em contato com o Sindicato Rural.";

/** Consulta com CPF e data de nascimento (mesma resposta para "não existe" e "não confere"). */
export async function consultarPorCpf(
  repo: Repo,
  corpo: unknown,
  segredo: string,
  hoje = new Date(),
): Promise<ResultadoConsulta> {
  const entrada = (corpo && typeof corpo === "object" ? corpo : {}) as Record<string, unknown>;
  const cpf = typeof entrada.cpf === "string" ? entrada.cpf : "";
  const nascimento = parseDataNascimento(typeof entrada.dataNascimento === "string" ? entrada.dataNascimento : "", hoje);
  if (!cpfValido(cpf) || !nascimento) {
    return { ok: false, mensagem: "Verifique o CPF e a data de nascimento." };
  }

  const aluno = await repo.findAlunoByCpf(somenteDigitos(cpf));
  if (!aluno || !aluno.dataNascimento || aluno.dataNascimento !== nascimento) {
    return { ok: false, mensagem: NAO_ENCONTRADO };
  }

  return { ok: true, token: assinarTokenAluno(aluno.id, segredo), aluno: await montarConsulta(repo, aluno) };
}

export async function consultarPorAlunoId(repo: Repo, alunoId: string): Promise<ConsultaAluno | null> {
  const aluno = await repo.getAluno(alunoId);
  return aluno ? montarConsulta(repo, aluno) : null;
}

async function montarConsulta(repo: Repo, aluno: Aluno): Promise<ConsultaAluno> {
  const [inscricoes, certificados] = await Promise.all([
    repo.listInscricoesByAluno(aluno.id),
    repo.listCertificadosByAluno(aluno.id),
  ]);
  const turmas = new Map<string, Turma>();
  await Promise.all(
    [...new Set(inscricoes.map((i) => i.turmaId))].map(async (id) => {
      const t = await repo.getTurma(id);
      if (t) turmas.set(id, t);
    }),
  );

  const lista: InscricaoDoAluno[] = [];
  for (const insc of inscricoes) {
    const turma = turmas.get(insc.turmaId);
    if (!turma) continue;
    const cert = certificados.find((c) => c.inscricaoId === insc.id) ?? null;
    const grupoVisivel = insc.grupoLiberado && (insc.status === "confirmada" || insc.status === "concluida");
    lista.push({
      id: insc.id,
      turmaId: turma.id,
      cursoNome: turma.cursoNome,
      cargaHoraria: turma.cargaHoraria,
      local: turma.local,
      endereco: turma.endereco,
      mapsUrl: turma.mapsUrl,
      encontros: [...turma.encontros].sort((a, b) => a.data.localeCompare(b.data)),
      status: insc.status,
      statusTurma: turma.status,
      dataInscricao: insc.dataInscricao,
      grupoWhatsapp: grupoVisivel ? turma.whatsappGrupoUrl : null,
      percentualFrequencia: insc.percentualFrequencia,
      aprovadoInstrutor: insc.aprovadoInstrutor,
      certificado: cert
        ? { id: cert.id, codigo: cert.codigo, emitidoEm: cert.emitidoEm, temArquivo: Boolean(cert.arquivoId) }
        : null,
    });
  }

  // Primeiro as inscrições em andamento (pela data do curso), depois o histórico.
  const ativa = (i: InscricaoDoAluno) => STATUS_INSCRICAO_ATIVA.includes(i.status);
  const inicio = (i: InscricaoDoAluno) => primeiroDia({ encontros: i.encontros }) ?? "9999-12-31";
  lista.sort((a, b) => {
    if (ativa(a) !== ativa(b)) return ativa(a) ? -1 : 1;
    return ativa(a) ? inicio(a).localeCompare(inicio(b)) : inicio(b).localeCompare(inicio(a));
  });

  return { primeiroNome: primeiroNome(aluno.nome), nome: aluno.nome, inscricoes: lista };
}

export interface ArquivoParaBaixar {
  nome: string;
  mime: string;
  conteudo: Uint8Array | string;
}

/** Arquivo do certificado. Com alunoId, só devolve se o certificado for dele. */
export async function arquivoDoCertificado(
  repo: Repo,
  certificadoId: string,
  alunoId: string | null,
): Promise<ArquivoParaBaixar | null> {
  const cert = await repo.getCertificado(certificadoId);
  if (!cert || (alunoId !== null && cert.alunoId !== alunoId)) return null;
  if (cert.arquivoId) {
    const arquivo = await repo.getArquivo(cert.arquivoId);
    if (!arquivo) return null;
    return { nome: arquivo.nome, mime: arquivo.mime, conteudo: new Uint8Array(Buffer.from(arquivo.base64, "base64")) };
  }
  return {
    nome: `certificado-${cert.codigo}.html`,
    mime: "text/html; charset=utf-8",
    conteudo: gerarCertificadoHTML(cert),
  };
}
