/**
 * Formatos trocados entre o navegador e as APIs.
 * Os dados públicos nunca levam CPF, telefone ou nome de outros alunos.
 */

import type {
  Aluno,
  CategoriaAluno,
  Certificado,
  CursoTipo,
  Encontro,
  Inscricao,
  InscricaoStatus,
  Turma,
  TurmaStatus,
} from "./types";

/** Como o sistema está funcionando neste ambiente. */
export type ModoSistema = "producao" | "demonstracao" | "desligado";

export interface TurmaPublica {
  id: string;
  cursoNome: string;
  tipoCurso: CursoTipo;
  eixo: string | null;
  descricao: string | null;
  cargaHoraria: number;
  local: string;
  endereco: string | null;
  mapsUrl: string | null;
  municipio: string;
  encontros: Encontro[];
  capacidade: number;
  vagasRestantes: number;
  status: TurmaStatus;
  aceitaInscricao: boolean;
}

export interface InscricaoSiteInput {
  turmaId: string;
  nome: string;
  cpf: string;
  dataNascimento: string;
  telefone: string;
  categoria: CategoriaAluno;
  municipio: string;
  aceitePrivacidade: boolean;
  /** Campo escondido contra robôs: tem que vir vazio. */
  site?: string;
}

export interface ErroCampo {
  campo: keyof InscricaoSiteInput | "geral";
  mensagem: string;
}

export type ResultadoInscricao =
  | {
      ok: true;
      status: InscricaoStatus;
      titulo: string;
      mensagem: string;
      token: string;
      primeiroNome: string;
      turma: TurmaPublica;
    }
  | {
      ok: false;
      titulo: string;
      mensagem: string;
      erros?: ErroCampo[];
    };

export interface InscricaoDoAluno {
  id: string;
  turmaId: string;
  cursoNome: string;
  cargaHoraria: number;
  local: string;
  endereco: string | null;
  mapsUrl: string | null;
  encontros: Encontro[];
  status: InscricaoStatus;
  statusTurma: TurmaStatus;
  dataInscricao: string;
  grupoWhatsapp: string | null;
  percentualFrequencia: number;
  aprovadoInstrutor: boolean;
  certificado: { id: string; codigo: string; emitidoEm: string; temArquivo: boolean } | null;
}

export interface ConsultaAluno {
  primeiroNome: string;
  nome: string;
  inscricoes: InscricaoDoAluno[];
}

export type ResultadoConsulta =
  | { ok: true; token: string; aluno: ConsultaAluno }
  | { ok: false; mensagem: string };

/* ---------------- Área do sindicato ---------------- */

export interface SessaoEquipe {
  modo: ModoSistema;
  autorizado: boolean;
  email: string | null;
  mensagem?: string;
}

export type CertificadoResumo = Certificado;

export interface DadosPainel {
  modo: ModoSistema;
  turmas: Turma[];
  inscricoes: Inscricao[];
  alunos: Aluno[];
  certificados: CertificadoResumo[];
  geradoEm: string;
}

export interface TurmaInput {
  cursoNome: string;
  tipoCurso: CursoTipo;
  eixo: string | null;
  descricao: string | null;
  cargaHoraria: number;
  instrutorNome: string | null;
  local: string;
  endereco: string | null;
  mapsUrl: string | null;
  municipio: string;
  encontros: Encontro[];
  capacidade: number;
  minParticipantes: number | null;
  status: TurmaStatus;
  publicadaNoPortal: boolean;
  confirmacaoAutomatica: boolean;
  whatsappGrupoUrl: string | null;
  supervisorSenar: { nome: string; contato: string } | null;
  numeroOficio: string | null;
  sicpProjetoId: string | null;
  numeroProjeto: string | null;
  prestacaoEnviadaEm: string | null;
}

export interface InscricaoPatch {
  status?: InscricaoStatus;
  documentacaoOk?: boolean;
  grupoLiberado?: boolean;
  presencas?: Inscricao["presencas"];
  evadido?: boolean;
  aprovadoInstrutor?: boolean;
  observacao?: string | null;
}

export interface AlunoInput {
  nome: string;
  cpf: string;
  dataNascimento: string;
  telefone: string;
  categoria: CategoriaAluno;
  municipio: string;
  propriedade?: string | null;
  atividadePrincipal?: string | null;
  associado?: boolean;
}

export interface InscricaoEquipeInput extends AlunoInput {
  turmaId: string;
  /** A equipe confirma que o aluno autorizou o uso dos dados. */
  autorizacaoAluno: boolean;
}

export interface ResultadoImportacao {
  criados: number;
  ignorados: number;
  invalidos: { linha: number; motivo: string }[];
}
