/**
 * Tipos do domínio, alinhados ao SICP (sistema do SENAR-SP).
 *
 * - Participantes no SICP são de três tipos: produtor, trabalhador e familiar.
 * - Cada dia de curso tem até dois períodos (manhã e tarde), como no
 *   quadro de frequência do SICP.
 * - Frequência mínima para aprovação: 100% (regra do SICP).
 */

export type CursoTipo = "FPR" | "PromocaoSocial" | "Tecnico";

/** Tipos de participante aceitos pelo SICP. */
export type CategoriaAluno = "produtor" | "trabalhador" | "familiar";

export type TurmaStatus =
  | "mobilizacao"
  | "solicitada"
  | "confirmada"
  | "em_andamento"
  | "concluida"
  | "cancelada";

export type InscricaoStatus =
  | "pendente"
  | "confirmada"
  | "lista_espera"
  | "concluida"
  | "reprovada"
  | "desistente";

export type OrigemInscricao = "site" | "sindicato";

export interface Consentimento {
  versao: string;
  aceitoEm: string;
}

export interface Aluno {
  id: string;
  sindicatoId: string;
  nome: string;
  /** CPF formatado: 000.000.000-00 */
  cpf: string;
  /** AAAA-MM-DD, ou "" quando o sindicato ainda não registrou. */
  dataNascimento: string;
  /** Formatado: (12) 99999-9999 */
  telefone: string;
  email: string | null;
  categoria: CategoriaAluno;
  municipio: string;
  propriedade: string | null;
  atividadePrincipal: string | null;
  associado: boolean;
  /** Ids de curso (slug do título) já concluídos. */
  cursosConcluidos: string[];
  consentimento: Consentimento | null;
  createdAt: string;
  updatedAt: string;
}

export interface Encontro {
  /** Início do dia de aula em ISO com fuso de Brasília. */
  data: string;
  cargaHoraria: number;
  /** Ex.: "08:00-12:00". Nulo quando não há período da manhã. */
  horarioManha: string | null;
  /** Ex.: "13:00-17:00". Nulo quando não há período da tarde. */
  horarioTarde: string | null;
}

export interface Turma {
  id: string;
  sindicatoId: string;
  /** Slug do título do curso: identifica "o mesmo curso" entre turmas. */
  cursoId: string;
  cursoNome: string;
  tipoCurso: CursoTipo;
  eixo: string | null;
  descricao: string | null;
  /** Carga horária total do curso. */
  cargaHoraria: number;
  instrutorNome: string | null;
  local: string;
  endereco: string | null;
  mapsUrl: string | null;
  municipio: string;
  encontros: Encontro[];
  /** Número máximo de participantes. */
  capacidade: number;
  minParticipantes: number | null;
  status: TurmaStatus;
  publicadaNoPortal: boolean;
  confirmacaoAutomatica: boolean;
  whatsappGrupoUrl: string | null;
  supervisorSenar: { nome: string; contato: string } | null;
  numeroOficio: string | null;
  /** projeto.id do SICP (igual ao grade_id do site do SENAR). */
  sicpProjetoId: string | null;
  /** Número do projeto no SICP, ex.: 123-2026. */
  numeroProjeto: string | null;
  /** Quando a equipe marcou a prestação de contas como enviada no SICP. */
  prestacaoEnviadaEm: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Presença em um dia de aula, com os dois períodos do quadro do SICP. */
export interface Presenca {
  /** Data do encontro (AAAA-MM-DD). */
  encontroData: string;
  primeiroPeriodo: boolean;
  segundoPeriodo: boolean;
}

export interface Inscricao {
  id: string;
  sindicatoId: string;
  turmaId: string;
  cursoId: string;
  alunoId: string;
  alunoNome: string;
  cpfSnapshot: string;
  telefoneSnapshot: string;
  categoriaSnapshot: CategoriaAluno;
  prioridade: number;
  status: InscricaoStatus;
  origem: OrigemInscricao;
  grupoLiberado: boolean;
  documentacaoOk: boolean;
  dataInscricao: string;
  presencas: Presenca[];
  percentualFrequencia: number;
  evadido: boolean;
  aprovadoInstrutor: boolean;
  aptoCertificado: boolean;
  certificadoEmitido: boolean;
  certificadoId: string | null;
  certificadoCodigoValidacao: string | null;
  observacao: string | null;
  updatedAt: string;
}

export interface Certificado {
  id: string;
  sindicatoId: string;
  inscricaoId: string;
  alunoId: string;
  alunoNome: string;
  cursoId: string;
  cursoNome: string;
  turmaId: string;
  cargaHoraria: number;
  codigo: string;
  /** Arquivo enviado pelo sindicato (PDF do SENAR). Nulo = gerado pela plataforma. */
  arquivoId: string | null;
  fileName: string | null;
  emitidoEm: string;
}

export interface Arquivo {
  id: string;
  nome: string;
  mime: string;
  base64: string;
  tamanho: number;
  createdAt: string;
}

export const categoriaLabels: Record<CategoriaAluno, string> = {
  produtor: "Produtor rural",
  trabalhador: "Trabalhador rural",
  familiar: "Familiar de produtor ou trabalhador",
};

export const categoriaDescricoes: Record<CategoriaAluno, string> = {
  produtor: "Proprietário, arrendatário, parceiro ou meeiro de imóvel rural.",
  trabalhador: "Exerce atividade no meio rural, com ou sem registro em carteira.",
  familiar: "Cônjuge, filho ou outro familiar de produtor ou de trabalhador rural.",
};

export const turmaStatusLabels: Record<TurmaStatus, string> = {
  mobilizacao: "Mobilização",
  solicitada: "Solicitada ao SENAR",
  confirmada: "Confirmada",
  em_andamento: "Em andamento",
  concluida: "Concluída",
  cancelada: "Cancelada",
};

export const inscricaoStatusLabels: Record<InscricaoStatus, string> = {
  pendente: "Aguardando confirmação",
  confirmada: "Confirmada",
  lista_espera: "Lista de espera",
  concluida: "Concluída",
  reprovada: "Não aprovado",
  desistente: "Desistente",
};

export const cursoTipoLabels: Record<CursoTipo, string> = {
  FPR: "Formação Profissional Rural",
  PromocaoSocial: "Promoção Social",
  Tecnico: "Curso Técnico",
};

export const cursoTipoCurto: Record<CursoTipo, string> = {
  FPR: "Formação profissional",
  PromocaoSocial: "Promoção social",
  Tecnico: "Técnico",
};
