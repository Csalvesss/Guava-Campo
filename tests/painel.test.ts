import { describe, expect, it } from "vitest";
import { gerarEncontros, type PrazoPrestacao, type SituacaoPrazo } from "@/lib/business-rules";
import { isoDoDia } from "@/lib/dates";
import {
  combina,
  grupoDaTurma,
  mensagemParaAluno,
  nomeDeArquivo,
  pendencias,
  planilhaDoQuadro,
  quadroDaTurma,
  situacaoDoCertificado,
  statusEfetivo,
  textoDoPrazo,
  turmaParaInput,
} from "@/lib/painel";
import type { Turma } from "@/lib/types";
import { HOJE, estadoDeTeste, inscricaoDe, turmaDe } from "./apoio/dados";

const meioDia = (dia: string) => new Date(isoDoDia(dia, "12:00"));

describe("busca", () => {
  it("ignora acento e maiúsculas", () => {
    expect(combina("jose", "José Carlos Pereira")).toBe(true);
    expect(combina("PEREIRA", "José Carlos Pereira")).toBe(true);
    expect(combina("", "qualquer coisa")).toBe(true);
    expect(combina("maria", "José Carlos Pereira", null, undefined)).toBe(false);
  });

  it("acha CPF e telefone pelos números, com ou sem pontuação", () => {
    expect(combina("12345678909", "123.456.789-09")).toBe(true);
    expect(combina("98111 0001", "(12) 98111-0001")).toBe(true);
    expect(combina("12", "(12) 98111-0001", "Maria")).toBe(true);
    expect(combina("maria 12", "Maria", "(12) 98111-0001")).toBe(false);
  });
});

describe("situação da turma no painel", () => {
  const base = turmaDe(estadoDeTeste(), "demo-horta");
  // Aulas em 7, 8 e 9/12/2026.
  const turma: Turma = { ...base, encontros: gerarEncontros({ inicio: "2026-12-07", quantidade: 3, pularFimDeSemana: true, horarioManha: "08:00-12:00", horarioTarde: "13:00-17:00" }) };

  it("turma confirmada vira em andamento e depois concluída sozinha", () => {
    expect(statusEfetivo(turma, meioDia("2026-12-06"))).toBe("confirmada");
    expect(statusEfetivo(turma, meioDia("2026-12-07"))).toBe("em_andamento");
    expect(statusEfetivo(turma, meioDia("2026-12-09"))).toBe("em_andamento");
    expect(statusEfetivo(turma, meioDia("2026-12-10"))).toBe("concluida");
  });

  it("mobilização e cancelada não mudam com a data", () => {
    expect(statusEfetivo({ ...turma, status: "mobilizacao" }, meioDia("2026-12-10"))).toBe("mobilizacao");
    expect(statusEfetivo({ ...turma, status: "cancelada" }, meioDia("2026-12-08"))).toBe("cancelada");
  });

  it("agrupa nas abas certas", () => {
    expect(grupoDaTurma(turma, meioDia("2026-12-01"))).toBe("proximas");
    expect(grupoDaTurma(turma, meioDia("2026-12-08"))).toBe("andamento");
    expect(grupoDaTurma(turma, meioDia("2026-12-10"))).toBe("concluidas");
    expect(grupoDaTurma({ ...turma, status: "cancelada" }, meioDia("2026-12-08"))).toBe("canceladas");
  });

  it("monta os dados para salvar sem levar id e datas de controle", () => {
    const input = turmaParaInput(turma, { capacidade: 20 });
    expect(input.capacidade).toBe(20);
    expect(input.cursoNome).toBe("Horticultura orgânica");
    expect(input.encontros).toEqual(turma.encontros);
    expect(Object.keys(input)).not.toContain("id");
    expect(Object.keys(input)).not.toContain("createdAt");
  });
});

describe("texto do prazo da prestação", () => {
  const prazo = (situacao: SituacaoPrazo, diasRestantes: number): PrazoPrestacao => ({
    fim: "2026-11-25",
    prazo: "2026-12-15",
    diasRestantes,
    situacao,
  });

  it.each([
    [prazo("enviada", -3), "verde", "Prestação enviada"],
    [prazo("vencido", -1), "vermelho", "Venceu há 1 dia"],
    [prazo("vencido", -4), "vermelho", "Venceu há 4 dias"],
    [prazo("urgente", 0), "vermelho", "Vence hoje"],
    [prazo("urgente", 1), "vermelho", "Vence amanhã"],
    [prazo("urgente", 4), "vermelho", "Vence em 4 dias"],
    [prazo("atencao", 8), "amarelo", "Vence em 8 dias"],
    [prazo("em_dia", 15), "cinza", "Vence em 15 dias"],
  ])("%o -> %s, %s", (entrada, tom, texto) => {
    expect(textoDoPrazo(entrada)).toEqual({ tom, texto });
  });
});

describe("pendências da tela inicial", () => {
  it("lista o que falta resolver nos dados de exemplo, do mais urgente para o menos", () => {
    const estado = estadoDeTeste();
    const lista = pendencias(estado.turmas, estado.inscricoes, HOJE);
    expect(lista.map((p) => p.id)).toEqual([
      "certificados-demo-motosserra",
      "pendentes-demo-horta",
      "pendentes-demo-nr31",
      "minimo-demo-horta",
      "prestacao-demo-motosserra",
    ]);
    const porId = new Map(lista.map((p) => [p.id, p]));
    expect(porId.get("certificados-demo-motosserra")?.titulo).toBe("1 certificado para emitir");
    expect(porId.get("pendentes-demo-horta")?.titulo).toBe("3 inscrições para confirmar");
    expect(porId.get("minimo-demo-horta")).toMatchObject({
      titulo: "Faltam 4 inscritos para o mínimo",
      texto: "Horticultura orgânica, início em 14 dias.",
    });
    // Motosserra terminou em 29/11: prazo em 19/12, ainda com folga.
    expect(porId.get("prestacao-demo-motosserra")).toMatchObject({
      tom: "azul",
      titulo: "Prestação de contas: vence em 12 dias",
      texto: "Operação segura de motosserra. Prazo: 19/12/2026.",
      href: "/sindicato/turmas/demo-motosserra?aba=prestacao",
    });
  });

  it("prestação vencida vai para o topo", () => {
    const estado = estadoDeTeste();
    const [primeira] = pendencias(estado.turmas, estado.inscricoes, meioDia("2026-12-21"));
    expect(primeira).toMatchObject({
      id: "prestacao-demo-motosserra",
      tom: "vermelho",
      titulo: "Prestação de contas vencida",
      texto: "Operação segura de motosserra. O prazo venceu em 19/12/2026; o SICP permanece bloqueado até o envio.",
    });
  });

  it("avisa o dia de aula que ficou sem presença lançada", () => {
    const estado = estadoDeTeste();
    for (const i of estado.inscricoes) if (i.turmaId === "demo-apicultura") i.presencas = [];
    const lista = pendencias(estado.turmas, estado.inscricoes, HOJE);
    expect(lista.find((p) => p.id === "frequencia-demo-apicultura")?.titulo).toBe("Lançar a presença de 06/12");
  });

  it("avisa quando abre vaga e há gente na lista de espera", () => {
    const estado = estadoDeTeste();
    inscricaoDe(estado, "demo-nr31", "Pedro Henrique Gomes").status = "desistente";
    const lista = pendencias(estado.turmas, estado.inscricoes, HOJE);
    expect(lista.find((p) => p.id === "espera-demo-nr31")?.titulo).toBe("Vaga disponível e 1 pessoa na lista de espera");
  });

  it("turma cancelada não gera pendência", () => {
    const estado = estadoDeTeste();
    for (const t of estado.turmas) t.status = "cancelada";
    expect(pendencias(estado.turmas, estado.inscricoes, HOJE)).toEqual([]);
  });
});

describe("quadro de frequência no formato do SICP", () => {
  it("tem 1º e 2º período de cada dia e o resultado de cada aluno", () => {
    const estado = estadoDeTeste();
    const turma = turmaDe(estado, "demo-motosserra");
    const [cabecalho, ...linhas] = planilhaDoQuadro(turma, estado.inscricoes);
    expect(cabecalho).toEqual([
      "Nome",
      "CPF",
      "27/11 1º período",
      "27/11 2º período",
      "28/11 1º período",
      "28/11 2º período",
      "29/11 1º período",
      "29/11 2º período",
      "% de presença",
      "Evadido",
      "Aprovado",
      "Certificado",
    ]);
    const antonio = inscricaoDe(estado, "demo-motosserra", "Antônio Ribeiro da Silva");
    const sebastiao = inscricaoDe(estado, "demo-motosserra", "Sebastião Alves");
    expect(linhas.map((l) => l[0])).toEqual(["Antônio Ribeiro da Silva", "Pedro Henrique Gomes", "Sebastião Alves"]);
    expect(linhas[0]).toEqual([
      "Antônio Ribeiro da Silva",
      antonio.cpfSnapshot,
      ...Array(6).fill("Sim"),
      "100%",
      "Não",
      "Sim",
      antonio.certificadoCodigoValidacao,
    ]);
    expect(linhas[2]).toEqual(["Sebastião Alves", sebastiao.cpfSnapshot, ...Array(4).fill("Sim"), "", "", "66%", "Não", "Não", ""]);
    expect(quadroDaTurma(turma, estado.inscricoes)).toEqual({ previstos: 10, inscritos: 3, aprovados: 2, reprovados: 1, evadidos: 0 });
  });

  it("explica a situação do certificado de cada aluno", () => {
    const estado = estadoDeTeste();
    const antonio = inscricaoDe(estado, "demo-motosserra", "Antônio Ribeiro da Silva");
    const pedro = inscricaoDe(estado, "demo-motosserra", "Pedro Henrique Gomes");
    const sebastiao = inscricaoDe(estado, "demo-motosserra", "Sebastião Alves");
    expect(situacaoDoCertificado(antonio, true)).toEqual({ tom: "verde", texto: "Certificado emitido" });
    expect(situacaoDoCertificado(pedro, true)).toEqual({ tom: "amarelo", texto: "Pronto para emitir" });
    expect(situacaoDoCertificado({ ...pedro, aprovadoInstrutor: false }, true)).toEqual({ tom: "amarelo", texto: "Falta a aprovação do instrutor" });
    expect(situacaoDoCertificado(sebastiao, true)).toEqual({ tom: "vermelho", texto: "Frequência de 66%" });
    expect(situacaoDoCertificado(sebastiao, false)).toEqual({ tom: "cinza", texto: "Curso em andamento" });
    expect(situacaoDoCertificado({ ...sebastiao, evadido: true }, true)).toEqual({ tom: "cinza", texto: "Evadido ou desligado" });
  });

  it("nome do arquivo sem acento e sem espaço", () => {
    expect(nomeDeArquivo("quadro", "Horticultura orgânica")).toBe("quadro-horticultura-organica.csv");
    expect(nomeDeArquivo("inscritos", "!!!")).toBe("inscritos-turma.csv");
  });
});

describe("mensagem de WhatsApp para o aluno", () => {
  it("vaga confirmada: datas, horário, local, grupo e a regra dos 100%", () => {
    const estado = estadoDeTeste();
    const turma = turmaDe(estado, "demo-horta");
    const jose = inscricaoDe(estado, "demo-horta", "José Carlos Pereira");
    expect(mensagemParaAluno(jose, turma)).toBe(
      [
        "Olá, José. Esta é uma mensagem do Sindicato Rural de São José dos Campos.",
        "Sua vaga no curso Horticultura orgânica está confirmada.",
        "Datas: 21, 22 e 23 de dezembro, das 8h às 17h.",
        "Local: Sede do Sindicato Rural, Rua Exemplo, 100 · Centro · São José dos Campos.",
        "Grupo da turma: https://chat.whatsapp.com/exemplo-horta",
        "Para receber o certificado, é obrigatória a presença em todas as aulas, nos períodos da manhã e da tarde.",
      ].join("\n"),
    );
  });

  it("inscrição recebida, lista de espera e certificado disponível", () => {
    const estado = estadoDeTeste();
    const maria = inscricaoDe(estado, "demo-horta", "Maria Aparecida dos Santos");
    const rosa = inscricaoDe(estado, "demo-nr31", "Rosa Maria Oliveira");
    const antonio = inscricaoDe(estado, "demo-motosserra", "Antônio Ribeiro da Silva");
    const assinatura = "Esta é uma mensagem do Sindicato Rural de São José dos Campos.";
    expect(mensagemParaAluno(maria, turmaDe(estado, "demo-horta"))).toBe(
      `Olá, Maria. ${assinatura} Recebemos sua inscrição no curso Horticultura orgânica (21, 22 e 23 de dezembro). A confirmação da vaga será enviada por este canal.`,
    );
    expect(mensagemParaAluno(rosa, turmaDe(estado, "demo-nr31"))).toBe(
      `Olá, Rosa. ${assinatura} As vagas do curso NR 31.8 · Aplicação segura de agrotóxicos estão preenchidas e sua inscrição está na lista de espera. Em caso de desistência, entraremos em contato por este canal.`,
    );
    expect(mensagemParaAluno(antonio, turmaDe(estado, "demo-motosserra"), "https://guavacampo.netlify.app")).toBe(
      `Olá, Antônio. ${assinatura} Seu certificado do curso Operação segura de motosserra está disponível. Para fazer o download, acesse https://guavacampo.netlify.app/minhas-inscricoes.`,
    );
    expect(mensagemParaAluno(antonio, turmaDe(estado, "demo-motosserra"))).toBe(
      `Olá, Antônio. ${assinatura} Seu certificado do curso Operação segura de motosserra está disponível. O download pode ser feito no site, em “Minhas inscrições”.`,
    );
  });
});
