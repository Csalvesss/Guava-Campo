/**
 * Lado da equipe do sindicato no navegador: chamadas às APIs do painel.
 * Em produção, cada chamada leva o token do login Google (Firebase Auth).
 * Na demonstração, o servidor libera sem login e os dados são fictícios.
 */

import type {
  AlunoInput,
  DadosPainel,
  InscricaoEquipeInput,
  InscricaoPatch,
  ResultadoImportacao,
  SessaoEquipe,
  TurmaInput,
} from "@/lib/api-types";
import { authDaEquipe } from "@/lib/firebase";
import type { Aluno, Certificado, Inscricao, Turma } from "@/lib/types";
import { baixarArquivo, chamar } from "./http";

export type { Falha } from "./http";

async function cabecalhoDeAcesso(): Promise<Record<string, string>> {
  try {
    const usuario = (await authDaEquipe())?.currentUser;
    return usuario ? { Authorization: `Bearer ${await usuario.getIdToken()}` } : {};
  } catch {
    return {};
  }
}

async function equipe<T>(url: string, init: RequestInit = {}) {
  return chamar<T>(url, { ...init, headers: { ...(await cabecalhoDeAcesso()), ...init.headers } });
}

const corpo = (dados: unknown) => JSON.stringify(dados);
const id = (valor: string) => encodeURIComponent(valor);

export const apiEquipe = {
  sessao: () => equipe<SessaoEquipe>("/api/admin/sessao"),
  dados: () => equipe<DadosPainel>("/api/admin/dados"),

  criarTurma: (input: TurmaInput) =>
    equipe<{ turma: Turma }>("/api/admin/turmas", { method: "POST", body: corpo(input) }),
  atualizarTurma: (turmaId: string, input: TurmaInput) =>
    equipe<{ turma: Turma }>(`/api/admin/turmas/${id(turmaId)}`, { method: "PUT", body: corpo(input) }),
  excluirTurma: (turmaId: string) => equipe<{ ok: true }>(`/api/admin/turmas/${id(turmaId)}`, { method: "DELETE" }),

  inscrever: (input: InscricaoEquipeInput) =>
    equipe<{ aluno: Aluno; inscricao: Inscricao }>("/api/admin/inscricoes", { method: "POST", body: corpo(input) }),
  atualizarInscricao: (inscricaoId: string, patch: InscricaoPatch) =>
    equipe<{ inscricao: Inscricao }>(`/api/admin/inscricoes/${id(inscricaoId)}`, { method: "PATCH", body: corpo(patch) }),

  cadastrarAluno: (input: AlunoInput) =>
    equipe<{ aluno: Aluno }>("/api/admin/alunos", { method: "POST", body: corpo(input) }),
  importarAlunos: (alunos: Record<string, string | boolean>[]) =>
    equipe<{ resultado: ResultadoImportacao }>("/api/admin/alunos/importar", { method: "POST", body: corpo({ alunos }) }),

  emitirCertificado: (inscricaoId: string, arquivo: { nome: string; mime: string; base64: string } | null) =>
    equipe<{ certificado: Certificado }>("/api/admin/certificados", {
      method: "POST",
      body: corpo({ inscricaoId, arquivo }),
    }),
  async baixarCertificado(certificadoId: string) {
    return baixarArquivo(`/api/admin/certificados/${id(certificadoId)}`, await cabecalhoDeAcesso(), "certificado");
  },

  resetarDemonstracao: () => equipe<{ ok: true }>("/api/admin/demonstracao", { method: "POST" }),
};
