import { encontrosOrdenados } from "./business-rules";
import { diaDaSemana, diaLocal, diasEntre, formatFullDate, formatShortDate } from "./dates";
import type { Encontro } from "./types";

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];
const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
/** Abreviaturas usuais em português: "dez.", mas "maio" por extenso. */
const MESES_ABREVIADOS = ["jan.", "fev.", "mar.", "abr.", "maio", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."];
const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const SEMANA_CURTA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

/** "a, b e c" */
export function juntarLista(itens: string[]): string {
  if (itens.length <= 1) return itens[0] ?? "";
  return `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;
}

function diasUnicos(encontros: Encontro[]): string[] {
  return [...new Set(encontrosOrdenados(encontros).map((e) => diaLocal(e.data)))];
}

/** "12, 13 e 14 de março" · "30 de março e 1º de abril" */
export function diasPorExtenso(encontros: Encontro[]): string {
  const dias = diasUnicos(encontros);
  if (dias.length === 0) return "Datas a definir";
  const grupos: { chave: string; mes: number; dias: number[] }[] = [];
  for (const dia of dias) {
    const [y, m, d] = dia.split("-").map(Number);
    const chave = `${y}-${m}`;
    const ultimo = grupos[grupos.length - 1];
    if (ultimo?.chave === chave) ultimo.dias.push(d);
    else grupos.push({ chave, mes: m, dias: [d] });
  }
  return juntarLista(grupos.map((g) => `${juntarLista(g.dias.map((d) => (d === 1 ? "1º" : String(d))))} de ${MESES[g.mes - 1]}`));
}

/** "quinta a sábado" (dias seguidos) ou "terça e quinta". */
export function diasDaSemanaPorExtenso(encontros: Encontro[]): string {
  const dias = diasUnicos(encontros);
  if (dias.length === 0) return "";
  const nomes = dias.map((d) => SEMANA[diaDaSemana(d)]);
  const seguidos = dias.every((d, i) => i === 0 || diasEntre(dias[i - 1], d) === 1);
  if (seguidos && dias.length >= 3) return `${nomes[0]} a ${nomes[nomes.length - 1]}`;
  return juntarLista(nomes);
}

export type CalendarioDoDia = {
  dia: string;
  /** "mar" */
  mes: string;
  /** "qui" */
  semana: string;
  /** "mar.", "maio" */
  mesAbreviado: string;
  /** "quinta" */
  diaDaSemana: string;
};

/** Primeiro dia do curso, em partes, para a coluna de data. */
export function calendarioDoInicio(encontros: Encontro[]): CalendarioDoDia | null {
  const primeiro = diasUnicos(encontros)[0];
  if (!primeiro) return null;
  const [, m, d] = primeiro.split("-").map(Number);
  const semana = diaDaSemana(primeiro);
  return {
    dia: String(d),
    mes: MESES_CURTOS[m - 1],
    semana: SEMANA_CURTA[semana],
    mesAbreviado: MESES_ABREVIADOS[m - 1],
    diaDaSemana: SEMANA[semana],
  };
}

/** "De segunda a quarta, 3 dias de aula", "Terça e quinta, 2 dias de aula" ou "Sábado, 1 dia de aula". */
export function resumoDosDias(encontros: Encontro[]): string {
  const dias = `${quantidadeDeDias(encontros)} de aula`;
  const semana = diasDaSemanaPorExtenso(encontros);
  if (!semana) return maiuscula(dias);
  const seguidos = semana.includes(" a ");
  return `${seguidos ? `De ${semana}` : maiuscula(semana)}, ${dias}`;
}

function maiuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Horário do dia de aula: "8h às 17h" (do começo da manhã ao fim da tarde). */
export function horarioDoDia(encontros: Encontro[]): string | null {
  const primeiro = encontrosOrdenados(encontros)[0];
  if (!primeiro) return null;
  const faixa = (h: string | null) => h?.match(/^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/) ?? null;
  const manha = faixa(primeiro.horarioManha);
  const tarde = faixa(primeiro.horarioTarde);
  const inicio = manha?.[1] ?? tarde?.[1];
  const fim = tarde?.[2] ?? manha?.[2];
  if (!inicio || !fim) return null;
  return horarioLegivel(`${inicio}-${fim}`);
}

export type TomVagas = "livre" | "poucas" | "cheia";

/** Texto e cor das vagas: "8 vagas disponíveis", "1 vaga disponível", "Turma completa". */
export function situacaoDasVagas(vagas: number): { texto: string; tom: TomVagas } {
  if (vagas <= 0) return { texto: "Turma completa", tom: "cheia" };
  if (vagas === 1) return { texto: "1 vaga disponível", tom: "poucas" };
  return { texto: `${vagas} vagas disponíveis`, tom: vagas <= 5 ? "poucas" : "livre" };
}

/** "09 dez a 10 dez" ou "09/12/2026" quando é um dia só. */
export function periodoDasDatas(encontros: Encontro[]): string {
  const lista = encontrosOrdenados(encontros);
  if (lista.length === 0) return "Datas a definir";
  const primeiro = lista[0].data;
  const ultimo = lista[lista.length - 1].data;
  if (diaLocal(primeiro) === diaLocal(ultimo)) return formatFullDate(primeiro);
  return `${formatShortDate(primeiro)} a ${formatShortDate(ultimo)}`;
}

/** "08:00-12:00" -> "8h às 12h", com espaços não separáveis para a faixa não quebrar no meio da linha. */
export function horarioLegivel(horario: string | null): string | null {
  if (!horario) return null;
  const m = horario.match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
  if (!m) return horario;
  const parte = (h: string, min: string) => `${Number(h)}h${min === "00" ? "" : min}`;
  return `${parte(m[1], m[2])}\u00a0às\u00a0${parte(m[3], m[4])}`;
}

/** "Manhã das 8h às 12h e tarde das 13h às 17h" (usa o primeiro dia como referência). */
export function horariosDaTurma(encontros: Encontro[]): string | null {
  const primeiro = encontrosOrdenados(encontros)[0];
  if (!primeiro) return null;
  const manha = horarioLegivel(primeiro.horarioManha);
  const tarde = horarioLegivel(primeiro.horarioTarde);
  if (manha && tarde) return `Manhã das ${manha} e tarde das ${tarde}`;
  if (manha) return `Manhã das ${manha}`;
  if (tarde) return `Tarde das ${tarde}`;
  return null;
}

export function quantidadeDeDias(encontros: Encontro[]): string {
  const n = new Set(encontros.map((e) => diaLocal(e.data))).size;
  return n === 1 ? "1 dia" : `${n} dias`;
}

/** "Início hoje", "Início amanhã", "Início em 5 dias". */
export function contagemParaInicio(encontros: Encontro[], hoje: Date = new Date()): string | null {
  const primeiro = encontrosOrdenados(encontros)[0];
  if (!primeiro) return null;
  const dias = diasEntre(diaLocal(hoje), diaLocal(primeiro.data));
  if (dias < 0) return "Em andamento";
  if (dias === 0) return "Início hoje";
  if (dias === 1) return "Início amanhã";
  return `Início em ${dias} dias`;
}

export function primeiroNome(nome: string): string {
  const p = nome.trim().split(/\s+/)[0] ?? "";
  return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();
}

export function plural(n: number, singular: string, pluralForm: string): string {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}
