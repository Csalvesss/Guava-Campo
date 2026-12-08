import "server-only";
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { emailsAutorizados, modoDoSistema } from "./config";
import { projetoDoFirebase } from "./firestore-repo";
import { json, respostaSistemaDesligado } from "./http";

export interface Equipe {
  email: string;
  demonstracao: boolean;
}

type Resultado = { ok: true; equipe: Equipe } | { ok: false; resposta: Response };

function negar(status: number, titulo: string, mensagem: string): Resultado {
  return { ok: false, resposta: json({ ok: false, titulo, mensagem }, status) };
}

/*
 * O token do login Google (Firebase Auth) é conferido aqui com a biblioteca
 * jose, e não com firebase-admin/auth: o módulo de autenticação do
 * firebase-admin carrega dependências que não abrem nas funções do Netlify e
 * derrubava as rotas da equipe. As regras são as mesmas do Firebase:
 * assinatura RS256 com as chaves públicas do Google, emissor e público iguais
 * ao projeto, validade, horário do login e usuário presente.
 */
const CHAVES_DO_GOOGLE = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

const globais = globalThis as { __guavaChavesGoogle?: JWTVerifyGetKey };

function chavesDoGoogle(): JWTVerifyGetKey {
  globais.__guavaChavesGoogle ??= createRemoteJWKSet(new URL(CHAVES_DO_GOOGLE));
  return globais.__guavaChavesGoogle;
}

/** Só para testes: troca as chaves do Google por chaves locais. */
export function usarChavesDeTeste(chaves: JWTVerifyGetKey | undefined) {
  globais.__guavaChavesGoogle = chaves;
}

type DadosDoToken = { email?: string; verificado?: boolean };

async function verificarTokenDoFirebase(token: string, projeto: string): Promise<DadosDoToken> {
  const { payload } = await jwtVerify(token, chavesDoGoogle(), {
    algorithms: ["RS256"],
    issuer: `https://securetoken.google.com/${projeto}`,
    audience: projeto,
    requiredClaims: ["exp", "iat", "sub", "auth_time"],
    clockTolerance: 5,
  });
  const authTime = payload.auth_time;
  if (typeof payload.sub !== "string" || payload.sub.length === 0 || payload.sub.length > 128) {
    throw new Error("Token sem usuário.");
  }
  if (typeof authTime !== "number" || authTime > Date.now() / 1000 + 5) {
    throw new Error("Horário do login inválido.");
  }
  return {
    email: typeof payload.email === "string" ? payload.email.toLowerCase() : undefined,
    verificado: typeof payload.email_verified === "boolean" ? payload.email_verified : undefined,
  };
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

  const projeto = projetoDoFirebase();
  if (!projeto) {
    return negar(503, "Acesso não configurado", "O projeto do Firebase não foi configurado no Netlify.");
  }

  let dados: DadosDoToken;
  try {
    dados = await verificarTokenDoFirebase(token, projeto);
  } catch {
    return negar(401, "Sessão expirada", "Sua sessão expirou. Entre novamente.");
  }

  const { email, verificado } = dados;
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
