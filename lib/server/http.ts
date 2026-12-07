import "server-only";
import { createHash } from "node:crypto";
import type { ErroCampo } from "@/lib/api-types";

/** Erro esperado (regra de negócio ou dado inválido), com mensagem para o usuário. */
export class ErroDeNegocio extends Error {
  constructor(
    readonly status: number,
    readonly titulo: string,
    mensagem: string,
    readonly erros?: ErroCampo[],
  ) {
    super(mensagem);
  }
}

const SEM_CACHE = { "Cache-Control": "no-store" };

export function json(dados: unknown, status = 200, cabecalhos: Record<string, string> = {}): Response {
  return Response.json(dados, { status, headers: { ...SEM_CACHE, ...cabecalhos } });
}

export function respostaDeErro(erro: unknown): Response {
  if (erro instanceof ErroDeNegocio) {
    return json({ ok: false, titulo: erro.titulo, mensagem: erro.message, erros: erro.erros }, erro.status);
  }
  console.error("[api] erro inesperado", erro);
  return json(
    {
      ok: false,
      titulo: "Erro inesperado",
      mensagem:
        "Não foi possível concluir a operação. Tente novamente em alguns minutos ou entre em contato com o Sindicato Rural.",
    },
    500,
  );
}

export function respostaSistemaDesligado(): Response {
  return json(
    {
      ok: false,
      titulo: "Inscrições online indisponíveis",
      mensagem: "O sistema de inscrições online está em implantação. Para se inscrever, entre em contato com o Sindicato Rural.",
    },
    503,
  );
}

export function respostaMuitasTentativas(): Response {
  return json(
    {
      ok: false,
      titulo: "Limite de tentativas atingido",
      mensagem: "Por segurança, aguarde alguns minutos antes de tentar novamente. Se precisar, entre em contato com o Sindicato Rural.",
    },
    429,
    { "Retry-After": "600" },
  );
}

/** Resposta de download de arquivo (nome com acento funciona em todos os navegadores). */
export function respostaDeArquivo(arquivo: { nome: string; mime: string; conteudo: Uint8Array | string }): Response {
  const ascii = arquivo.nome.normalize("NFD").replace(/[^\x20-\x7e]/g, "").replace(/["\\]/g, "_") || "arquivo";
  return new Response(arquivo.conteudo as BodyInit, {
    headers: {
      "Content-Type": arquivo.mime,
      "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(arquivo.nome)}`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/** IP de quem chamou (Netlify primeiro). Só é usado como chave de limite, nunca guardado puro. */
export function ipDoCliente(req: Request): string {
  return (
    req.headers.get("x-nf-client-connection-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "sem-ip"
  );
}

/** Chave de limite de tentativas sem guardar IP ou CPF em texto. */
export function chaveDeTentativa(rota: string, valor: string, segredo: string): string {
  const resumo = createHash("sha256").update(`${segredo}:${rota}:${valor}`).digest("hex").slice(0, 40);
  return `${rota}-${resumo}`;
}

export async function lerCorpoJson(req: Request, limiteBytes = 64 * 1024): Promise<unknown> {
  const tamanho = Number(req.headers.get("content-length") ?? "0");
  if (tamanho > limiteBytes) {
    throw new ErroDeNegocio(413, "Arquivo grande demais", "O envio passou do tamanho permitido.");
  }
  const texto = await req.text();
  if (texto.length > limiteBytes) {
    throw new ErroDeNegocio(413, "Arquivo grande demais", "O envio passou do tamanho permitido.");
  }
  try {
    return JSON.parse(texto);
  } catch {
    throw new ErroDeNegocio(400, "Dados inválidos", "Não foi possível ler os dados enviados.");
  }
}
