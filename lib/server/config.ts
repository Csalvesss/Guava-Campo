import "server-only";
import type { ModoSistema } from "@/lib/api-types";

/**
 * Como o sistema roda neste ambiente:
 *
 * - producao: FIREBASE_SERVICE_ACCOUNT configurada. Dados no Firestore,
 *   equipe entra com Google e precisa estar em ADMIN_EMAILS.
 * - demonstracao: sem Firebase, em desenvolvimento, em prévias do Netlify
 *   ou com DEMO_MODE=1. Dados de exemplo em memória, sem login.
 * - desligado: produção sem Firebase. Não recebe inscrições, para não
 *   guardar dado real de aluno em lugar provisório.
 *
 * Prévias do Netlify ficam sempre em demonstração, mesmo que a chave do
 * Firebase tenha sido cadastrada para todos os contextos: o código de um
 * pull request ainda não revisado nunca lê nem grava o banco real.
 */
const CONTEXTOS_DE_PREVIA = ["deploy-preview", "branch-deploy", "dev"];

export function modoDoSistema(): ModoSistema {
  if (CONTEXTOS_DE_PREVIA.includes(process.env.GUAVA_DEPLOY_CONTEXT ?? "")) return "demonstracao";
  if (process.env.FIREBASE_SERVICE_ACCOUNT?.trim()) return "producao";
  if (process.env.DEMO_MODE === "1") return "demonstracao";
  if (process.env.NODE_ENV !== "production") return "demonstracao";
  return "desligado";
}

const SEGREDO_DEMO = "demonstracao-guava-campo-nao-usar-em-producao";

/** Segredo para assinar o acesso do aluno no celular. */
export function segredoDeSessao(): string | null {
  const segredo = process.env.SESSION_SECRET?.trim();
  if (segredo && segredo.length >= 24) return segredo;
  return modoDoSistema() === "demonstracao" ? SEGREDO_DEMO : null;
}

/** E-mails da equipe com acesso ao painel. */
export function emailsAutorizados(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export const SINDICATO_ID = "sindicato-sjc";
