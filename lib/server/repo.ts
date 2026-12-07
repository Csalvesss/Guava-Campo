import type { Aluno, Arquivo, Certificado, Inscricao, Turma } from "@/lib/types";

/**
 * Operações dentro de uma transação. Leituras devolvem cópias; gravações só
 * valem no fim (commit), todas juntas. No Firestore isso vira
 * runTransaction; em memória, uma fila que executa uma de cada vez.
 */
export interface Tx {
  getTurma(id: string): Promise<Turma | null>;
  getTurmas(ids: string[]): Promise<Turma[]>;
  getAluno(id: string): Promise<Aluno | null>;
  getAlunos(ids: string[]): Promise<Aluno[]>;
  findAlunoByCpf(cpfDigits: string): Promise<Aluno | null>;
  getInscricao(id: string): Promise<Inscricao | null>;
  getCertificado(id: string): Promise<Certificado | null>;
  listInscricoesByTurma(turmaId: string): Promise<Inscricao[]>;
  listInscricoesByAluno(alunoId: string): Promise<Inscricao[]>;
  listInscricoesByCpf(cpfDigits: string): Promise<Inscricao[]>;

  putTurma(turma: Turma): void;
  deleteTurma(id: string): void;
  putAluno(aluno: Aluno): void;
  putInscricao(inscricao: Inscricao): void;
  putCertificado(certificado: Certificado): void;
  putArquivo(arquivo: Arquivo): void;
}

export interface Repo {
  readonly tipo: "memoria" | "firestore";
  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T>;

  listTurmas(): Promise<Turma[]>;
  getTurma(id: string): Promise<Turma | null>;
  listInscricoes(): Promise<Inscricao[]>;
  listInscricoesByTurma(turmaId: string): Promise<Inscricao[]>;
  listInscricoesByAluno(alunoId: string): Promise<Inscricao[]>;
  listAlunos(): Promise<Aluno[]>;
  getAluno(id: string): Promise<Aluno | null>;
  findAlunoByCpf(cpfDigits: string): Promise<Aluno | null>;
  listCertificados(): Promise<Certificado[]>;
  listCertificadosByAluno(alunoId: string): Promise<Certificado[]>;
  getCertificado(id: string): Promise<Certificado | null>;
  getArquivo(id: string): Promise<Arquivo | null>;

  /** Conta uma tentativa. Devolve false quando passou do limite na janela. */
  registrarTentativa(chave: string, limite: number, janelaMs: number): Promise<boolean>;

  /** Só na demonstração: volta aos dados de exemplo. */
  resetarDemonstracao?(): Promise<void>;
}
