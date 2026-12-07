/**
 * Datas sempre no fuso de Brasília, para o servidor (UTC) e o celular do
 * aluno mostrarem o mesmo dia. São Paulo não tem horário de verão desde 2019,
 * então o deslocamento fixo de -03:00 é seguro.
 */

export const FUSO = "America/Sao_Paulo";
const OFFSET = "-03:00";

const diaFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function toDate(value: string | Date): Date {
  return typeof value === "string" ? new Date(value) : value;
}

/** Dia no formato AAAA-MM-DD, no fuso de Brasília. */
export function diaLocal(value: string | Date): string {
  return diaFormatter.format(toDate(value));
}

/** Data/hora ISO de um dia (AAAA-MM-DD) e hora (HH:MM) em Brasília. */
export function isoDoDia(dia: string, hora = "08:00"): string {
  return `${dia}T${hora}:00.000${OFFSET}`;
}

function partes(dia: string): [number, number, number] {
  const [y, m, d] = dia.split("-").map(Number);
  return [y, m, d];
}

/** Soma dias corridos a um dia AAAA-MM-DD. */
export function somarDias(dia: string, n: number): string {
  const [y, m, d] = partes(dia);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Quantos dias vão de `de` até `ate` (positivo se `ate` for depois). */
export function diasEntre(de: string, ate: string): number {
  const [y1, m1, d1] = partes(de);
  const [y2, m2, d2] = partes(ate);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}

/** 0 = domingo ... 6 = sábado. */
export function diaDaSemana(dia: string): number {
  const [y, m, d] = partes(dia);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function fmt(options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, ...options });
}

const curto = fmt({ day: "2-digit", month: "short" });
const completo = fmt({ day: "2-digit", month: "2-digit", year: "numeric" });
const semanaLonga = fmt({ weekday: "long" });
const longo = fmt({ weekday: "long", day: "numeric", month: "long" });
const dataHora = fmt({ day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

const semPonto = (s: string) => s.replace(".", "");

/** "09 dez" */
export function formatShortDate(value: string | Date): string {
  return semPonto(curto.format(toDate(value)));
}

/** "09/12/2026" */
export function formatFullDate(value: string | Date): string {
  return completo.format(toDate(value));
}

/** "terça-feira" */
export function formatWeekdayLong(value: string | Date): string {
  return semanaLonga.format(toDate(value));
}

/** "terça-feira, 9 de dezembro" */
export function formatLongDate(value: string | Date): string {
  return longo.format(toDate(value));
}

/** "09/12/2026 08:00" */
export function formatDateTime(value: string | Date): string {
  return dataHora.format(toDate(value));
}

/** Converte "AAAA-MM-DD" em "DD/MM/AAAA". */
export function diaParaBr(dia: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return dia;
  const [y, m, d] = dia.split("-");
  return `${d}/${m}/${y}`;
}
