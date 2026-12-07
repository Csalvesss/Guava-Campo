import { describe, expect, it } from "vitest";
import {
  aptoParaCertificado,
  calcularFrequencia,
  contarPeriodos,
  gerarEncontros,
  horasDoPeriodo,
  motivoBloqueioInscricao,
  ordenarFilaPorPrioridade,
  prazoPrestacao,
  prestacaoEmAberto,
  prioridadePorCategoria,
  slugCurso,
  statusInicialInscricao,
  turmaAceitaInscricao,
  vagasRestantes,
} from "@/lib/business-rules";
import { diaLocal, diaParaBr, isoDoDia } from "@/lib/dates";
import type { Inscricao, Presenca, Turma } from "@/lib/types";
import { HOJE, estadoDeTeste, inscricaoDe, turmaDe } from "./apoio/dados";

const DIA_INTEIRO = { horarioManha: "08:00-12:00", horarioTarde: "13:00-17:00" };

/** Meio-dia em Brasília do dia AAAA-MM-DD. */
const meioDia = (dia: string) => new Date(isoDoDia(dia, "12:00"));

/** Turma de três dias inteiros a partir de `inicio`, pulando fim de semana. */
function turmaDeTresDias(inicio: string, mudancas: Partial<Turma> = {}): Turma {
  const base = turmaDe(estadoDeTeste(), "demo-horta");
  return {
    ...base,
    encontros: gerarEncontros({ inicio, quantidade: 3, pularFimDeSemana: true, ...DIA_INTEIRO }),
    prestacaoEnviadaEm: null,
    ...mudancas,
  };
}

describe("frequência por período, como no quadro do SICP", () => {
  const turma = { encontros: gerarEncontros({ inicio: "2026-12-07", quantidade: 3, pularFimDeSemana: true, ...DIA_INTEIRO }) };

  it("conta manhã e tarde separadas e arredonda para baixo", () => {
    const presencas: Presenca[] = [
      { encontroData: "2026-12-07", primeiroPeriodo: true, segundoPeriodo: true },
      { encontroData: "2026-12-08", primeiroPeriodo: true, segundoPeriodo: false },
      { encontroData: "2026-12-09", primeiroPeriodo: true, segundoPeriodo: true },
    ];
    expect(contarPeriodos(turma, presencas)).toEqual({ presentes: 5, total: 6 });
    // 5 de 6 = 83,3% -> 83%. Para o certificado precisa ser 100%.
    expect(calcularFrequencia(turma, presencas)).toBe(83);
  });

  it("100% só com todos os períodos; dia sem lançamento conta como falta", () => {
    const todos = ["2026-12-07", "2026-12-08", "2026-12-09"].map((d) => ({ encontroData: d, primeiroPeriodo: true, segundoPeriodo: true }));
    expect(calcularFrequencia(turma, todos)).toBe(100);
    expect(calcularFrequencia(turma, todos.slice(0, 2))).toBe(66);
    expect(calcularFrequencia(turma, [])).toBe(0);
  });

  it("ignora presença lançada em dia que não é da turma", () => {
    const presencas = [{ encontroData: "2026-12-10", primeiroPeriodo: true, segundoPeriodo: true }];
    expect(contarPeriodos(turma, presencas)).toEqual({ presentes: 0, total: 6 });
  });

  it("dia só de manhã vale um período", () => {
    const meioPeriodo = {
      encontros: gerarEncontros({ inicio: "2026-12-07", quantidade: 2, pularFimDeSemana: true, horarioManha: "08:00-12:00", horarioTarde: null }),
    };
    const presencas = [{ encontroData: "2026-12-07", primeiroPeriodo: true, segundoPeriodo: true }];
    expect(contarPeriodos(meioPeriodo, presencas)).toEqual({ presentes: 1, total: 2 });
    expect(calcularFrequencia(meioPeriodo, presencas)).toBe(50);
  });

  it("turma sem dias de aula fica com 0%", () => {
    expect(calcularFrequencia({ encontros: [] }, [])).toBe(0);
  });
});

describe("dias de aula", () => {
  it("pula sábado e domingo quando pedido", () => {
    // 11/12/2026 é sexta-feira.
    const encontros = gerarEncontros({ inicio: "2026-12-11", quantidade: 3, pularFimDeSemana: true, ...DIA_INTEIRO });
    expect(encontros.map((e) => diaLocal(e.data))).toEqual(["2026-12-11", "2026-12-14", "2026-12-15"]);
    expect(encontros[0]).toEqual({
      data: "2026-12-11T08:00:00.000-03:00",
      cargaHoraria: 8,
      horarioManha: "08:00-12:00",
      horarioTarde: "13:00-17:00",
    });
  });

  it("usa dias corridos quando não pula fim de semana", () => {
    const encontros = gerarEncontros({ inicio: "2026-12-11", quantidade: 3, pularFimDeSemana: false, ...DIA_INTEIRO });
    expect(encontros.map((e) => diaLocal(e.data))).toEqual(["2026-12-11", "2026-12-12", "2026-12-13"]);
  });

  it("dia só à tarde começa no horário da tarde", () => {
    const [dia] = gerarEncontros({ inicio: "2026-12-07", quantidade: 1, pularFimDeSemana: true, horarioManha: null, horarioTarde: "13:30-17:00" });
    expect(dia.data).toBe("2026-12-07T13:30:00.000-03:00");
    expect(dia.cargaHoraria).toBe(3.5);
  });

  it("calcula as horas do período", () => {
    expect(horasDoPeriodo("08:00-12:00")).toBe(4);
    expect(horasDoPeriodo("13:30-17:00")).toBe(3.5);
    expect(horasDoPeriodo("12:00-08:00")).toBe(0);
    expect(horasDoPeriodo("manhã")).toBe(0);
    expect(horasDoPeriodo(null)).toBe(0);
  });
});

describe("certificado e prioridade", () => {
  const base = { percentualFrequencia: 100, aprovadoInstrutor: true, evadido: false };

  it("certificado só com 100%, aprovação do instrutor e sem evasão", () => {
    expect(aptoParaCertificado(base)).toBe(true);
    expect(aptoParaCertificado({ ...base, percentualFrequencia: 99 })).toBe(false);
    expect(aptoParaCertificado({ ...base, aprovadoInstrutor: false })).toBe(false);
    expect(aptoParaCertificado({ ...base, evadido: true })).toBe(false);
  });

  it("produtor tem prioridade, depois familiar, depois trabalhador", () => {
    expect(prioridadePorCategoria("produtor")).toBe(1);
    expect(prioridadePorCategoria("familiar")).toBe(2);
    expect(prioridadePorCategoria("trabalhador")).toBe(3);
  });

  it("fila: prioridade primeiro, depois quem se inscreveu antes, sem mexer na lista original", () => {
    const fila = [
      { id: "c", prioridade: 3, dataInscricao: "2026-12-01T10:00:00Z" },
      { id: "b", prioridade: 1, dataInscricao: "2026-12-03T10:00:00Z" },
      { id: "a", prioridade: 1, dataInscricao: "2026-12-02T10:00:00Z" },
      { id: "d", prioridade: 2, dataInscricao: "2026-11-30T10:00:00Z" },
    ] as Inscricao[];
    expect(ordenarFilaPorPrioridade(fila).map((i) => i.id)).toEqual(["a", "b", "d", "c"]);
    expect(fila.map((i) => i.id)).toEqual(["c", "b", "a", "d"]);
  });

  it("situação da inscrição nova", () => {
    expect(statusInicialInscricao({ confirmacaoAutomatica: false }, true)).toBe("pendente");
    expect(statusInicialInscricao({ confirmacaoAutomatica: true }, true)).toBe("confirmada");
    expect(statusInicialInscricao({ confirmacaoAutomatica: true }, false)).toBe("lista_espera");
  });

  it("o mesmo curso tem o mesmo identificador, com ou sem acento", () => {
    expect(slugCurso("NR 31.8 · Aplicação segura de agrotóxicos")).toBe("nr-31-8-aplicacao-segura-de-agrotoxicos");
    expect(slugCurso("Horticultura Orgânica")).toBe(slugCurso("horticultura organica"));
    expect(slugCurso("!!!")).toBe("curso");
  });
});

describe("prazo da prestação de contas (20 dias depois do último dia)", () => {
  // Aulas em 23, 24 e 25/11/2026: o prazo é 15/12/2026.
  const turma = turmaDeTresDias("2026-11-23", { status: "concluida" });

  it.each([
    ["2026-12-04", 11, "em_dia"],
    ["2026-12-05", 10, "atencao"],
    ["2026-12-09", 6, "atencao"],
    ["2026-12-10", 5, "urgente"],
    ["2026-12-15", 0, "urgente"],
    ["2026-12-16", -1, "vencido"],
  ] as const)("em %s faltam %i dias: %s", (dia, diasRestantes, situacao) => {
    expect(prazoPrestacao(turma, meioDia(dia))).toEqual({ fim: "2026-11-25", prazo: "2026-12-15", diasRestantes, situacao });
  });

  it("depois de enviada, fica como enviada mesmo vencida", () => {
    const enviada = { ...turma, prestacaoEnviadaEm: "2026-12-01T10:00:00.000Z" };
    expect(prazoPrestacao(enviada, meioDia("2026-12-20"))?.situacao).toBe("enviada");
    expect(prestacaoEmAberto(enviada, meioDia("2026-12-20"))).toBeNull();
  });

  it("turma que o SENAR não aprovou não tem prestação", () => {
    for (const status of ["mobilizacao", "solicitada", "cancelada"] as const) {
      expect(prazoPrestacao({ ...turma, status }, meioDia("2026-12-07"))).toBeNull();
    }
  });

  it("só entra nas pendências a partir do último dia de aula", () => {
    expect(prestacaoEmAberto(turma, meioDia("2026-11-24"))).toBeNull();
    expect(prestacaoEmAberto(turma, meioDia("2026-11-25"))?.diasRestantes).toBe(20);
  });
});

describe("quem pode se inscrever", () => {
  it("um curso por CPF: quem já concluiu não faz de novo", () => {
    const estado = estadoDeTeste();
    const antonio = estado.alunos.find((a) => a.id === "demo-aluno-antonio")!;
    const novaTurma = { ...turmaDe(estado, "demo-motosserra"), id: "nova", status: "confirmada" as const };
    expect(motivoBloqueioInscricao(antonio, novaTurma, estado.inscricoes, estado.turmas)).toBe(
      "Este CPF já concluiu este curso. Cada participante pode realizar o mesmo curso apenas uma vez.",
    );
  });

  it("uma inscrição ativa por curso, reconhecendo a pessoa também pelo CPF", () => {
    const estado = estadoDeTeste();
    const maria = estado.alunos.find((a) => a.id === "demo-aluno-maria")!;
    const outraHorta = { ...turmaDe(estado, "demo-horta"), id: "outra-horta" };
    const mensagem = "Este CPF já possui inscrição neste curso.";
    expect(motivoBloqueioInscricao(maria, outraHorta, estado.inscricoes, estado.turmas)).toBe(mensagem);
    const recadastrada = { id: "outro-id", cpf: maria.cpf.replace(/\D/g, ""), cursosConcluidos: [] };
    expect(motivoBloqueioInscricao(recadastrada, outraHorta, estado.inscricoes, estado.turmas)).toBe(mensagem);
  });

  it("quem desistiu pode se inscrever de novo no mesmo curso", () => {
    const estado = estadoDeTeste();
    inscricaoDe(estado, "demo-horta", "Maria Aparecida dos Santos").status = "desistente";
    const maria = estado.alunos.find((a) => a.id === "demo-aluno-maria")!;
    const outraHorta = { ...turmaDe(estado, "demo-horta"), id: "outra-horta" };
    expect(motivoBloqueioInscricao(maria, outraHorta, estado.inscricoes, estado.turmas)).toBeNull();
  });

  it("não deixa fazer duas turmas no mesmo dia", () => {
    const estado = estadoDeTeste();
    const jose = estado.alunos.find((a) => a.id === "demo-aluno-jose")!;
    const diaDaHorta = diaLocal(turmaDe(estado, "demo-horta").encontros[0].data);
    const mesmoDia: Turma = {
      ...turmaDe(estado, "demo-ordenha"),
      id: "mesmo-dia",
      cursoId: "outro-curso",
      cursoNome: "Outro curso",
      encontros: gerarEncontros({ inicio: diaDaHorta, quantidade: 1, pularFimDeSemana: false, ...DIA_INTEIRO }),
    };
    expect(motivoBloqueioInscricao(jose, mesmoDia, estado.inscricoes, estado.turmas)).toBe(
      `Este CPF já está inscrito em “Horticultura orgânica” no dia ${diaParaBr(diaDaHorta)}. Não é permitida a inscrição em duas turmas com aulas no mesmo dia.`,
    );
  });

  it("libera quem não tem conflito", () => {
    const estado = estadoDeTeste();
    const joana = estado.alunos.find((a) => a.id === "demo-aluno-joana")!;
    expect(motivoBloqueioInscricao(joana, turmaDe(estado, "demo-ordenha"), estado.inscricoes, estado.turmas)).toBeNull();
  });
});

describe("vagas e inscrição pelo site", () => {
  it("lista de espera não ocupa vaga", () => {
    const estado = estadoDeTeste();
    expect(vagasRestantes(turmaDe(estado, "demo-horta"), estado.inscricoes)).toBe(11);
    expect(vagasRestantes(turmaDe(estado, "demo-nr31"), estado.inscricoes)).toBe(0);
  });

  it("aceita inscrição até o primeiro dia, só em turma publicada e aberta", () => {
    const estado = estadoDeTeste();
    expect(turmaAceitaInscricao(turmaDe(estado, "demo-horta"), HOJE)).toBe(true);
    expect(turmaAceitaInscricao(turmaDe(estado, "demo-apicultura"), HOJE)).toBe(false);
    expect(turmaAceitaInscricao(turmaDeTresDias("2026-12-07", { status: "confirmada" }), HOJE)).toBe(true);
    expect(turmaAceitaInscricao(turmaDeTresDias("2026-12-04", { status: "confirmada" }), HOJE)).toBe(false);
    expect(turmaAceitaInscricao(turmaDeTresDias("2026-12-21", { status: "confirmada", publicadaNoPortal: false }), HOJE)).toBe(false);
    expect(turmaAceitaInscricao(turmaDeTresDias("2026-12-21", { status: "cancelada" }), HOJE)).toBe(false);
  });
});
