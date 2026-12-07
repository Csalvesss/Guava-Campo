/**
 * Chamadas às APIs a partir do navegador, com mensagens simples quando algo
 * dá errado (sem conexão, limite de tentativas, sessão expirada).
 */

import type { ErroCampo } from "@/lib/api-types";

export interface Falha {
  ok: false;
  status: number;
  titulo: string;
  mensagem: string;
  erros?: ErroCampo[];
}

export type Sucesso<T> = { ok: true; status: number; dados: T };

export function tituloPadrao(status: number): string {
  if (status === 429) return "Muitas tentativas";
  if (status === 503) return "Sistema em preparação";
  if (status === 401) return "Acesso expirado";
  if (status === 403) return "Sem acesso";
  if (status === 404) return "Não encontrado";
  return "Não foi possível concluir";
}

const SEM_CONEXAO: Falha = {
  ok: false,
  status: 0,
  titulo: "Sem conexão",
  mensagem: "Não conseguimos falar com o site. Confira a internet e tente de novo.",
};

export async function chamar<T>(url: string, init: RequestInit = {}): Promise<Sucesso<T> | Falha> {
  let resposta: Response;
  try {
    resposta = await fetch(url, {
      ...init,
      cache: "no-store",
      headers: { Accept: "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
    });
  } catch {
    return SEM_CONEXAO;
  }

  let corpo: Record<string, unknown> | null = null;
  try {
    corpo = (await resposta.json()) as Record<string, unknown>;
  } catch {
    corpo = null;
  }

  if (resposta.ok && corpo && corpo.ok !== false) return { ok: true, status: resposta.status, dados: corpo as T };
  return {
    ok: false,
    status: resposta.status,
    titulo: typeof corpo?.titulo === "string" ? corpo.titulo : tituloPadrao(resposta.status),
    mensagem:
      typeof corpo?.mensagem === "string"
        ? corpo.mensagem
        : "Tente de novo em alguns minutos. Se precisar, fale com o sindicato pelo WhatsApp.",
    erros: Array.isArray(corpo?.erros) ? (corpo.erros as ErroCampo[]) : undefined,
  };
}

function nomeDoArquivo(cabecalho: string | null, padrao: string): string {
  if (!cabecalho) return padrao;
  const utf8 = cabecalho.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8) {
    try {
      return decodeURIComponent(utf8[1]);
    } catch {
      // segue para o nome simples
    }
  }
  return cabecalho.match(/filename="([^"]+)"/i)?.[1] ?? padrao;
}

/** Salva um Blob no aparelho com o nome indicado. */
export function salvarArquivo(nome: string, conteudo: Blob) {
  const url = URL.createObjectURL(conteudo);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

/** Baixa um arquivo de uma API (certificado) e salva no aparelho. Devolve a falha, ou null se deu certo. */
export async function baixarArquivo(url: string, cabecalhos: HeadersInit, padrao: string): Promise<Falha | null> {
  let resposta: Response;
  try {
    resposta = await fetch(url, { headers: cabecalhos, cache: "no-store" });
  } catch {
    return SEM_CONEXAO;
  }
  if (!resposta.ok) {
    let mensagem = "Não foi possível baixar agora. Tente de novo em alguns minutos.";
    try {
      const corpo = (await resposta.json()) as { mensagem?: string };
      if (corpo.mensagem) mensagem = corpo.mensagem;
    } catch {
      // mantém a mensagem padrão
    }
    return { ok: false, status: resposta.status, titulo: tituloPadrao(resposta.status), mensagem };
  }
  salvarArquivo(nomeDoArquivo(resposta.headers.get("content-disposition"), padrao), await resposta.blob());
  return null;
}
