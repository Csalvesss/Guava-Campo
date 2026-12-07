import { encontrosOrdenados } from "./business-rules";
import { diaDaSemana, diaLocal, diasEntre, formatFullDate, formatShortDate } from "./dates";
import type { Encontro } from "./types";

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];
const MESES_CURTOS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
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

/** Bloco de calendário do primeiro dia: { dia: "12", mes: "mar", semana: "qui" }. */
export function calendarioDoInicio(encontros: Encontro[]): { dia: string; mes: string; semana: string } | null {
  const primeiro = diasUnicos(encontros)[0];
  if (!primeiro) return null;
  const [, m, d] = primeiro.split("-").map(Number);
  return { dia: String(d), mes: MESES_CURTOS[m - 1], semana: SEMANA_CURTA[diaDaSemana(primeiro)] };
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

/** Texto e cor das vagas: "8 vagas", "Últimas 3 vagas", "Turma cheia". */
export function situacaoDasVagas(vagas: number): { texto: string; tom: TomVagas } {
  if (vagas <= 0) return { texto: "Turma cheia", tom: "cheia" };
  if (vagas === 1) return { texto: "Última vaga", tom: "poucas" };
  if (vagas <= 5) return { texto: `Últimas ${vagas} vagas`, tom: "poucas" };
  return { texto: `${vagas} vagas`, tom: "livre" };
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

/** "08:00-12:00" -> "8h às 12h" */
export function horarioLegivel(horario: string | null): string | null {
  if (!horario) return null;
  const m = horario.match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
  if (!m) return horario;
  const parte = (h: string, min: string) => `${Number(h)}h${min === "00" ? "" : min}`;
  return `${parte(m[1], m[2])} às ${parte(m[3], m[4])}`;
}

/** "Manhã 8h às 12h · Tarde 13h às 17h" (usa o primeiro dia como referência). */
export function horariosDaTurma(encontros: Encontro[]): string | null {
  const primeiro = encontrosOrdenados(encontros)[0];
  if (!primeiro) return null;
  const partes = [
    primeiro.horarioManha ? `Manhã ${horarioLegivel(primeiro.horarioManha)}` : null,
    primeiro.horarioTarde ? `Tarde ${horarioLegivel(primeiro.horarioTarde)}` : null,
  ].filter(Boolean);
  return partes.length ? partes.join(" · ") : null;
}

export function quantidadeDeDias(encontros: Encontro[]): string {
  const n = new Set(encontros.map((e) => diaLocal(e.data))).size;
  return n === 1 ? "1 dia" : `${n} dias`;
}

/** "Começa hoje", "Começa amanhã", "Começa em 5 dias". */
export function contagemParaInicio(encontros: Encontro[], hoje: Date = new Date()): string | null {
  const primeiro = encontrosOrdenados(encontros)[0];
  if (!primeiro) return null;
  const dias = diasEntre(diaLocal(hoje), diaLocal(primeiro.data));
  if (dias < 0) return "Já começou";
  if (dias === 0) return "Começa hoje";
  if (dias === 1) return "Começa amanhã";
  return `Começa em ${dias} dias`;
}

export function primeiroNome(nome: string): string {
  const p = nome.trim().split(/\s+/)[0] ?? "";
  return p.charAt(0).toUpperCase() + p.slice(1).toLowerCase();
}

export function plural(n: number, singular: string, pluralForm: string): string {
  return `${n} ${n === 1 ? singular : pluralForm}`;
}
