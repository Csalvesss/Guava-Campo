import { diaDaSemana, diaLocal, diasEntre, isoDoDia, somarDias } from "./dates";
import type {
  Aluno,
  CategoriaAluno,
  Encontro,
  Inscricao,
  InscricaoStatus,
  Presenca,
  Turma,
  TurmaStatus,
} from "./types";

/** Regra do SICP: percentualMinimoDeFrequencia = 100. */
export const FREQUENCIA_MINIMA = 100;

/** A prestação de contas vence 20 dias depois do fim do curso. */
export const PRAZO_PRESTACAO_DIAS = 20;

export const STATUS_OCUPA_VAGA: readonly InscricaoStatus[] = ["pendente", "confirmada", "concluida"];
export const STATUS_INSCRICAO_ATIVA: readonly InscricaoStatus[] = ["pendente", "confirmada", "lista_espera"];
export const STATUS_TURMA_ABERTA: readonly TurmaStatus[] = ["mobilizacao", "solicitada", "confirmada"];

export function normalizarCpf(cpf: string) {
  return cpf.replace(/\D/g, "");
}

/** Mesmo título = mesmo curso (base da regra "um curso por CPF"). */
export function slugCurso(nome: string): string {
  return (
    nome
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "curso"
  );
}

export function prioridadePorCategoria(categoria: CategoriaAluno): number {
  const prioridades: Record<CategoriaAluno, number> = {
    produtor: 1,
    familiar: 2,
    trabalhador: 3,
  };
  return prioridades[categoria];
}

/* ---------------- Encontros e frequência ---------------- */

export function encontrosOrdenados(encontros: Encontro[]): Encontro[] {
  return [...encontros].sort((a, b) => new Date(a.data).getTime() - new Date(b.data).getTime());
}

export function primeiroDia(turma: Pick<Turma, "encontros">): string | null {
  const lista = encontrosOrdenados(turma.encontros);
  return lista.length ? diaLocal(lista[0].data) : null;
}

export function ultimoDia(turma: Pick<Turma, "encontros">): string | null {
  const lista = encontrosOrdenados(turma.encontros);
  return lista.length ? diaLocal(lista[lista.length - 1].data) : null;
}

/** Quantos períodos (1 ou 2) o dia tem no quadro de frequência. */
export function periodosDoEncontro(encontro: Encontro): 1 | 2 {
  return encontro.horarioManha && encontro.horarioTarde ? 2 : 1;
}

/** Períodos (manhã/tarde) em que o aluno veio e total de períodos da turma, como no quadro do SICP. */
export function contarPeriodos(
  turma: Pick<Turma, "encontros">,
  presencas: Presenca[],
): { presentes: number; total: number } {
  let total = 0;
  let presentes = 0;
  for (const encontro of turma.encontros) {
    const periodos = periodosDoEncontro(encontro);
    total += periodos;
    const p = presencas.find((item) => item.encontroData === diaLocal(encontro.data));
    if (!p) continue;
    presentes += periodos === 2 ? Number(p.primeiroPeriodo) + Number(p.segundoPeriodo) : Number(p.primeiroPeriodo);
  }
  return { presentes, total };
}

/**
 * Percentual de presença, contando cada período (manhã/tarde) como no SICP.
 * Arredonda para baixo: 99,5% não vira 100%.
 */
export function calcularFrequencia(turma: Pick<Turma, "encontros">, presencas: Presenca[]): number {
  const { presentes, total } = contarPeriodos(turma, presencas);
  if (total === 0) return 0;
  return Math.floor((presentes / total) * 100);
}

export function aptoParaCertificado(insc: Pick<Inscricao, "percentualFrequencia" | "aprovadoInstrutor" | "evadido">): boolean {
  return !insc.evadido && insc.aprovadoInstrutor && insc.percentualFrequencia >= FREQUENCIA_MINIMA;
}

/** "08:00-12:00" -> 4 */
export function horasDoPeriodo(horario: string | null): number {
  if (!horario) return 0;
  const m = horario.match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
  if (!m) return 0;
  const inicio = Number(m[1]) * 60 + Number(m[2]);
  const fim = Number(m[3]) * 60 + Number(m[4]);
  return fim > inicio ? Math.round(((fim - inicio) / 60) * 10) / 10 : 0;
}

export function horarioValido(horario: string | null): boolean {
  return horario === null || horasDoPeriodo(horario) > 0;
}

/** Gera os dias de aula a partir do primeiro dia (opcionalmente pulando sábado e domingo). */
export function gerarEncontros(opcoes: {
  inicio: string;
  quantidade: number;
  pularFimDeSemana: boolean;
  horarioManha: string | null;
  horarioTarde: string | null;
}): Encontro[] {
  const quantidade = Math.max(1, Math.min(60, Math.floor(opcoes.quantidade)));
  const carga = horasDoPeriodo(opcoes.horarioManha) + horasDoPeriodo(opcoes.horarioTarde) || 8;
  const horaInicio = (opcoes.horarioManha ?? opcoes.horarioTarde ?? "08:00").slice(0, 5).padStart(5, "0");
  const encontros: Encontro[] = [];
  let dia = opcoes.inicio;
  while (encontros.length < quantidade) {
    const semana = diaDaSemana(dia);
    if (!opcoes.pularFimDeSemana || (semana !== 0 && semana !== 6)) {
      encontros.push({
        data: isoDoDia(dia, horaInicio),
        cargaHoraria: carga,
        horarioManha: opcoes.horarioManha,
        horarioTarde: opcoes.horarioTarde,
      });
    }
    dia = somarDias(dia, 1);
  }
  return encontros;
}

/* ---------------- Vagas e inscrição ---------------- */

export function contarVagasOcupadas(turmaId: string, inscricoes: Inscricao[]): number {
  return inscricoes.filter((i) => i.turmaId === turmaId && STATUS_OCUPA_VAGA.includes(i.status)).length;
}

export function vagasRestantes(turma: Pick<Turma, "id" | "capacidade">, inscricoes: Inscricao[]): number {
  return Math.max(turma.capacidade - contarVagasOcupadas(turma.id, inscricoes), 0);
}

export function turmaTemVaga(turma: Pick<Turma, "id" | "capacidade">, inscricoes: Inscricao[]): boolean {
  return vagasRestantes(turma, inscricoes) > 0;
}

/** Aceita inscrição pelo site até o dia de início. */
export function turmaAceitaInscricao(turma: Turma, hoje: Date = new Date()): boolean {
  if (!turma.publicadaNoPortal) return false;
  if (!STATUS_TURMA_ABERTA.includes(turma.status)) return false;
  const inicio = primeiroDia(turma);
  if (!inicio) return true;
  return diasEntre(diaLocal(hoje), inicio) >= 0;
}

export function statusInicialInscricao(turma: Pick<Turma, "confirmacaoAutomatica">, temVaga: boolean): InscricaoStatus {
  if (!temVaga) return "lista_espera";
  return turma.confirmacaoAutomatica ? "confirmada" : "pendente";
}

type AlunoParaRegra = Pick<Aluno, "id" | "cpf" | "cursosConcluidos">;

function pertenceAoAluno(inscricao: Inscricao, aluno: AlunoParaRegra) {
  const cpf = normalizarCpf(aluno.cpf);
  return inscricao.alunoId === aluno.id || (cpf.length > 0 && normalizarCpf(inscricao.cpfSnapshot) === cpf);
}

function dataBr(dia: string) {
  const [y, m, d] = dia.split("-");
  return `${d}/${m}/${y}`;
}

/**
 * Motivo para bloquear a inscrição, ou null se puder seguir.
 * Regras: um curso por CPF; uma inscrição ativa por curso; sem duas turmas no mesmo dia.
 */
export function motivoBloqueioInscricao(
  aluno: AlunoParaRegra,
  turmaAlvo: Turma,
  inscricoes: Inscricao[],
  turmas: Turma[],
): string | null {
  const doAluno = inscricoes.filter((i) => pertenceAoAluno(i, aluno));

  if (
    aluno.cursosConcluidos.includes(turmaAlvo.cursoId) ||
    doAluno.some((i) => i.cursoId === turmaAlvo.cursoId && i.status === "concluida")
  ) {
    return "Este CPF já concluiu este curso. Cada participante pode realizar o mesmo curso apenas uma vez.";
  }

  const ativa = doAluno.find((i) => i.cursoId === turmaAlvo.cursoId && STATUS_INSCRICAO_ATIVA.includes(i.status));
  if (ativa) {
    return "Este CPF já possui inscrição neste curso.";
  }

  const diasAlvo = new Set(turmaAlvo.encontros.map((e) => diaLocal(e.data)));
  for (const insc of doAluno) {
    if (!STATUS_INSCRICAO_ATIVA.includes(insc.status) || insc.turmaId === turmaAlvo.id) continue;
    const outra = turmas.find((t) => t.id === insc.turmaId);
    if (!outra) continue;
    const choque = outra.encontros.find((e) => diasAlvo.has(diaLocal(e.data)));
    if (choque) {
      return `Este CPF já está inscrito em “${outra.cursoNome}” no dia ${dataBr(diaLocal(choque.data))}. Não é permitida a inscrição em duas turmas com aulas no mesmo dia.`;
    }
  }

  return null;
}

export function ordenarFilaPorPrioridade(inscricoes: Inscricao[]): Inscricao[] {
  return [...inscricoes].sort((a, b) => {
    if (a.prioridade !== b.prioridade) return a.prioridade - b.prioridade;
    return new Date(a.dataInscricao).getTime() - new Date(b.dataInscricao).getTime();
  });
}

/* ---------------- Prestação de contas ---------------- */

export type SituacaoPrazo = "em_dia" | "atencao" | "urgente" | "vencido" | "enviada";

export interface PrazoPrestacao {
  fim: string;
  prazo: string;
  diasRestantes: number;
  situacao: SituacaoPrazo;
}

/** Turmas que chegaram a ser aprovadas pelo SENAR (só elas têm prestação de contas). */
const STATUS_COM_PRESTACAO: readonly TurmaStatus[] = ["confirmada", "em_andamento", "concluida"];

/** Prazo da prestação de contas: fim do curso + 20 dias. */
export function prazoPrestacao(turma: Turma, hoje: Date = new Date()): PrazoPrestacao | null {
  const fim = ultimoDia(turma);
  if (!fim || !STATUS_COM_PRESTACAO.includes(turma.status)) return null;
  const prazo = somarDias(fim, PRAZO_PRESTACAO_DIAS);
  const diasRestantes = diasEntre(diaLocal(hoje), prazo);
  let situacao: SituacaoPrazo;
  if (turma.prestacaoEnviadaEm) situacao = "enviada";
  else if (diasRestantes < 0) situacao = "vencido";
  else if (diasRestantes <= 5) situacao = "urgente";
  else if (diasRestantes <= 10) situacao = "atencao";
  else situacao = "em_dia";
  return { fim, prazo, diasRestantes, situacao };
}

/** A prestação só começa a contar depois que o curso termina. */
export function prestacaoEmAberto(turma: Turma, hoje: Date = new Date()): PrazoPrestacao | null {
  const prazo = prazoPrestacao(turma, hoje);
  if (!prazo || prazo.situacao === "enviada") return null;
  if (diasEntre(prazo.fim, diaLocal(hoje)) < 0) return null;
  return prazo;
}

/* ---------------- Resumo do painel ---------------- */

export function resumirSindicato(turmas: Turma[], inscricoes: Inscricao[], alunos: Aluno[], hoje: Date = new Date()) {
  return {
    turmasAbertas: turmas.filter((t) => turmaAceitaInscricao(t, hoje)).length,
    turmasEmAndamento: turmas.filter((t) => ["confirmada", "em_andamento"].includes(t.status)).length,
    aguardandoConfirmacao: inscricoes.filter((i) => i.status === "pendente").length,
    listaEspera: inscricoes.filter((i) => i.status === "lista_espera").length,
    alunosCadastrados: alunos.length,
    aptosSemCertificado: inscricoes.filter((i) => i.aptoCertificado && !i.certificadoEmitido).length,
    abaixoDaFrequencia: inscricoes.filter(
      (i) => ["confirmada", "concluida"].includes(i.status) && i.percentualFrequencia > 0 && i.percentualFrequencia < FREQUENCIA_MINIMA,
    ).length,
    prestacoesEmAberto: turmas
      .map((t) => ({ turma: t, prazo: prestacaoEmAberto(t, hoje) }))
      .filter((item): item is { turma: Turma; prazo: PrazoPrestacao } => item.prazo !== null)
      .sort((a, b) => a.prazo.diasRestantes - b.prazo.diasRestantes),
  };
}
