import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Acesso do aluno sem senha: depois de se inscrever (ou consultar com CPF e
 * data de nascimento), o celular guarda este token assinado. Ele só permite
 * ver as próprias inscrições.
 */

const VALIDADE_MS = 180 * 24 * 60 * 60 * 1000;

function base64url(dados: Buffer | string): string {
  return Buffer.from(dados).toString("base64url");
}

function assinatura(conteudo: string, segredo: string): string {
  return createHmac("sha256", segredo).update(conteudo).digest("base64url");
}

export function assinarTokenAluno(alunoId: string, segredo: string, agora = Date.now()): string {
  const conteudo = base64url(JSON.stringify({ a: alunoId, e: agora + VALIDADE_MS, v: 1 }));
  return `${conteudo}.${assinatura(conteudo, segredo)}`;
}

/** Devolve o id do aluno, ou null se o token for inválido ou estiver vencido. */
export function verificarTokenAluno(token: string, segredo: string, agora = Date.now()): string | null {
  const [conteudo, recebida, sobra] = token.split(".");
  if (!conteudo || !recebida || sobra !== undefined) return null;

  const esperada = Buffer.from(assinatura(conteudo, segredo));
  const veio = Buffer.from(recebida);
  if (esperada.length !== veio.length || !timingSafeEqual(esperada, veio)) return null;

  try {
    const dados = JSON.parse(Buffer.from(conteudo, "base64url").toString("utf8")) as { a?: unknown; e?: unknown };
    if (typeof dados.a !== "string" || typeof dados.e !== "number" || dados.e < agora) return null;
    return dados.a;
  } catch {
    return null;
  }
}

export function tokenDoCabecalho(req: Request): string | null {
  const valor = req.headers.get("authorization") ?? "";
  const m = valor.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}
