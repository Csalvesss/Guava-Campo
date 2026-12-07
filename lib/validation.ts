/**
 * Validações usadas no formulário (celular) e de novo no servidor.
 * As mensagens são curtas e em linguagem simples.
 */

import { diaLocal } from "./dates";

export function somenteDigitos(value: string): string {
  return value.replace(/\D/g, "");
}

/** Confere os dígitos verificadores do CPF. */
export function cpfValido(value: string): boolean {
  const cpf = somenteDigitos(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  const digito = (base: string, pesoInicial: number) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (pesoInicial - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };

  const d1 = digito(cpf.slice(0, 9), 10);
  const d2 = digito(cpf.slice(0, 10), 11);
  return d1 === Number(cpf[9]) && d2 === Number(cpf[10]);
}

/** 00000000000 -> 000.000.000-00 */
export function formatarCpf(value: string): string {
  const d = somenteDigitos(value).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

/** Completa os 2 dígitos verificadores de uma base de 9 dígitos (usado nos dados de exemplo e nos testes). */
export function completarCpf(base9: string): string {
  const base = somenteDigitos(base9).slice(0, 9);
  const calc = (b: string, peso: number) => {
    let soma = 0;
    for (let i = 0; i < b.length; i++) soma += Number(b[i]) * (peso - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  const d1 = calc(base, 10);
  const d2 = calc(base + d1, 11);
  return formatarCpf(`${base}${d1}${d2}`);
}

/**
 * Aceita "DD/MM/AAAA" ou "AAAA-MM-DD". Devolve "AAAA-MM-DD" ou null.
 * Idade aceita: de 14 a 110 anos.
 */
export function parseDataNascimento(value: string, hoje: Date = new Date()): string | null {
  const texto = value.trim();
  let y: number, m: number, d: number;

  const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (br) {
    [d, m, y] = [Number(br[1]), Number(br[2]), Number(br[3])];
  } else if (iso) {
    [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  } else {
    return null;
  }

  const data = new Date(Date.UTC(y, m - 1, d));
  if (data.getUTCFullYear() !== y || data.getUTCMonth() !== m - 1 || data.getUTCDate() !== d) return null;

  const dia = `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const hojeDia = diaLocal(hoje);
  const [hy, hm, hd] = hojeDia.split("-").map(Number);
  let idade = hy - y;
  if (hm < m || (hm === m && hd < d)) idade -= 1;
  if (idade < 14 || idade > 110) return null;
  return dia;
}

/** Máscara enquanto digita: DD/MM/AAAA */
export function mascaraData(value: string): string {
  const d = somenteDigitos(value).slice(0, 8);
  return d.replace(/^(\d{2})(\d)/, "$1/$2").replace(/^(\d{2})\/(\d{2})(\d)/, "$1/$2/$3");
}

/**
 * Telefone brasileiro com DDD (fixo ou celular). Aceita +55 na frente.
 * Devolve "(12) 99999-9999" / "(12) 3922-0000" ou null.
 */
export function normalizarTelefone(value: string): string | null {
  let d = somenteDigitos(value);
  if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
  if (d.length === 11 && d[2] !== "9") return null;
  if (d.length !== 10 && d.length !== 11) return null;
  if (d[0] === "0") return null;
  const ddd = d.slice(0, 2);
  const numero = d.slice(2);
  const meio = numero.length === 9 ? 5 : 4;
  return `(${ddd}) ${numero.slice(0, meio)}-${numero.slice(meio)}`;
}

/** Máscara enquanto digita: (12) 99999-9999 */
export function mascaraTelefone(value: string): string {
  const d = somenteDigitos(value).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  if (resto.length <= 4) return `(${ddd}) ${resto}`;
  const meio = resto.length === 9 ? 5 : 4;
  return `(${ddd}) ${resto.slice(0, meio)}-${resto.slice(meio)}`;
}

/** Nome completo: pelo menos duas palavras, só letras (com acento), espaço, apóstrofo, ponto e hífen. */
export function normalizarNome(value: string): string | null {
  const nome = value.replace(/\s+/g, " ").trim();
  if (nome.length < 5 || nome.length > 120) return null;
  if (!/^[\p{L}][\p{L} '.\-]*$/u.test(nome)) return null;
  if (nome.split(" ").filter((p) => p.length > 0).length < 2) return null;
  return nome;
}

export function normalizarTextoCurto(value: unknown, max = 120): string | null {
  if (typeof value !== "string") return null;
  const texto = value.replace(/\s+/g, " ").trim();
  if (!texto) return null;
  return texto.slice(0, max);
}

/** Só aceita links http(s). */
export function urlSegura(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

/** Link do WhatsApp com mensagem pronta. */
export function linkWhatsapp(telefone: string, mensagem?: string): string {
  let d = somenteDigitos(telefone);
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  const texto = mensagem ? `?text=${encodeURIComponent(mensagem)}` : "";
  return `https://wa.me/${d}${texto}`;
}
