/**
 * Lado do aluno no navegador: chamadas às APIs públicas e o acesso guardado
 * no celular (um código assinado, nunca o CPF ou a data de nascimento).
 */

import type { ConsultaAluno, InscricaoSiteInput, ResultadoInscricao } from "@/lib/api-types";
import { baixarArquivo, chamar, type Falha } from "./http";

export type { Falha } from "./http";

const CHAVE_ACESSO = "guava-campo-aluno-token-v1";
const EVENTO_ACESSO = "guava:acesso-aluno";

export function lerAcessoDoAparelho(): string | null {
  try {
    return window.localStorage.getItem(CHAVE_ACESSO);
  } catch {
    return null;
  }
}

/** Para useSyncExternalStore: avisa quando o acesso muda (nesta aba ou em outra). */
export function assinarAcesso(aoMudar: () => void): () => void {
  const noStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === CHAVE_ACESSO) aoMudar();
  };
  window.addEventListener("storage", noStorage);
  window.addEventListener(EVENTO_ACESSO, aoMudar);
  return () => {
    window.removeEventListener("storage", noStorage);
    window.removeEventListener(EVENTO_ACESSO, aoMudar);
  };
}

export function guardarAcessoNoAparelho(token: string) {
  try {
    window.localStorage.setItem(CHAVE_ACESSO, token);
  } catch {
    // Navegação anônima ou armazenamento cheio: o aluno consulta de novo com CPF.
  }
  window.dispatchEvent(new Event(EVENTO_ACESSO));
}

export function esquecerAparelho() {
  try {
    window.localStorage.removeItem(CHAVE_ACESSO);
  } catch {
    // nada a fazer
  }
  window.dispatchEvent(new Event(EVENTO_ACESSO));
}

export type InscricaoFeita = Extract<ResultadoInscricao, { ok: true }>;

export function enviarInscricao(dados: InscricaoSiteInput) {
  return chamar<InscricaoFeita>("/api/inscricoes", { method: "POST", body: JSON.stringify(dados) });
}

export function consultarComCpf(cpf: string, dataNascimento: string) {
  return chamar<{ ok: true; token: string; aluno: ConsultaAluno }>("/api/consulta", {
    method: "POST",
    body: JSON.stringify({ cpf, dataNascimento }),
  });
}

export function consultarComAcesso(token: string) {
  return chamar<{ ok: true; aluno: ConsultaAluno }>("/api/consulta", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

/** Baixa o certificado do aluno para o celular. */
export function baixarCertificado(token: string, certificadoId: string): Promise<Falha | null> {
  return baixarArquivo(
    `/api/consulta/certificados/${encodeURIComponent(certificadoId)}`,
    { Authorization: `Bearer ${token}` },
    "certificado",
  );
}
