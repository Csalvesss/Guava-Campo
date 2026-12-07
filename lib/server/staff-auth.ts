import "server-only";
import { getAuth } from "firebase-admin/auth";
import { emailsAutorizados, modoDoSistema } from "./config";
import { appAdmin } from "./firestore-repo";
import { json, respostaSistemaDesligado } from "./http";

export interface Equipe {
  email: string;
  demonstracao: boolean;
}

type Resultado = { ok: true; equipe: Equipe } | { ok: false; resposta: Response };

function negar(status: number, titulo: string, mensagem: string): Resultado {
  return { ok: false, resposta: json({ ok: false, titulo, mensagem }, status) };
}

/**
 * Confere quem é da equipe:
 * - demonstração: libera sem login (dados fictícios);
 * - produção: token do Firebase Auth (login Google) e e-mail na lista ADMIN_EMAILS.
 */
export async function autenticarEquipe(req: Request): Promise<Resultado> {
  const modo = modoDoSistema();
  if (modo === "desligado") return { ok: false, resposta: respostaSistemaDesligado() };
  if (modo === "demonstracao") return { ok: true, equipe: { email: "demonstracao", demonstracao: true } };

  const cabecalho = req.headers.get("authorization") ?? "";
  const token = cabecalho.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  if (!token) return negar(401, "Entre com sua conta", "Entre com a conta Google da equipe.");

  let email: string | undefined;
  let verificado: boolean | undefined;
  try {
    const decodificado = await getAuth(appAdmin()).verifyIdToken(token);
    email = decodificado.email?.toLowerCase();
    verificado = decodificado.email_verified;
  } catch {
    return negar(401, "Sessão expirada", "Sua sessão expirou. Entre novamente.");
  }

  if (!email || verificado === false) {
    return negar(403, "E-mail não verificado", "Use uma conta Google com e-mail verificado.");
  }
  const autorizados = emailsAutorizados();
  if (autorizados.length === 0) {
    return negar(403, "Acesso não configurado", "Nenhum e-mail da equipe foi cadastrado ainda (variável ADMIN_EMAILS no Netlify).");
  }
  if (!autorizados.includes(email)) {
    return negar(403, "Sem acesso", `O e-mail ${email} não tem acesso ao painel. Peça ao responsável para incluir.`);
  }
  return { ok: true, equipe: { email, demonstracao: false } };
}
