import "server-only";
import type {
  DadosPainel,
  InscricaoPatch,
  ModoSistema,
  ResultadoImportacao,
  TurmaInput,
} from "@/lib/api-types";
import {
  aptoParaCertificado,
  calcularFrequencia,
  horarioValido,
  motivoBloqueioInscricao,
  normalizarCpf,
  prioridadePorCategoria,
  slugCurso,
  statusInicialInscricao,
  turmaTemVaga,
} from "@/lib/business-rules";
import { diaLocal } from "@/lib/dates";
import { PRIVACY_POLICY_VERSION } from "@/lib/privacy";
import type {
  Aluno,
  Arquivo,
  Certificado,
  CursoTipo,
  Encontro,
  Inscricao,
  InscricaoStatus,
  Presenca,
  Turma,
  TurmaStatus,
} from "@/lib/types";
import { normalizarTextoCurto, urlSegura } from "@/lib/validation";
import { SINDICATO_ID } from "./config";
import { ErroDeNegocio } from "./http";
import type { Repo } from "./repo";
import { codigoCertificado, idDoAluno, novoId, validarDadosAluno, type DadosAluno } from "./services-comum";

const TIPOS_CURSO: CursoTipo[] = ["FPR", "PromocaoSocial", "Tecnico"];
const STATUS_TURMA: TurmaStatus[] = ["mobilizacao", "solicitada", "confirmada", "em_andamento", "concluida", "cancelada"];
const STATUS_INSCRICAO: InscricaoStatus[] = ["pendente", "confirmada", "lista_espera", "concluida", "reprovada", "desistente"];

const invalido = (mensagem: string) => new ErroDeNegocio(400, "Verifique os dados", mensagem);

export async function dadosDoPainel(repo: Repo, modo: ModoSistema): Promise<DadosPainel> {
  const [turmas, inscricoes, alunos, certificados] = await Promise.all([
    repo.listTurmas(),
    repo.listInscricoes(),
    repo.listAlunos(),
    repo.listCertificados(),
  ]);
  return { modo, turmas, inscricoes, alunos, certificados, geradoEm: new Date().toISOString() };
}

/* ---------------- Turmas ---------------- */

function numero(valor: unknown, min: number, max: number, campo: string): number {
  const n = typeof valor === "number" ? valor : Number(valor);
  if (!Number.isFinite(n) || n < min || n > max) throw invalido(`${campo}: use um número entre ${min} e ${max}.`);
  return Math.round(n * 10) / 10;
}

function textoOuNulo(valor: unknown, max: number): string | null {
  return normalizarTextoCurto(valor, max);
}

function validarEncontros(valor: unknown): Encontro[] {
  if (!Array.isArray(valor)) throw invalido("Informe os dias de aula.");
  if (valor.length > 60) throw invalido("No máximo 60 dias de aula por turma.");
  const lista = valor.map((item, i) => {
    const e = (item ?? {}) as Record<string, unknown>;
    const data = typeof e.data === "string" ? e.data : "";
    if (!data || Number.isNaN(new Date(data).getTime())) throw invalido(`Dia de aula ${i + 1}: data inválida.`);
    const horarioManha = typeof e.horarioManha === "string" && e.horarioManha.trim() ? e.horarioManha.trim() : null;
    const horarioTarde = typeof e.horarioTarde === "string" && e.horarioTarde.trim() ? e.horarioTarde.trim() : null;
    if (!horarioValido(horarioManha) || !horarioValido(horarioTarde)) {
      throw invalido(`Dia de aula ${i + 1}: horário inválido. Use o formato 08:00-12:00.`);
    }
    return {
      data: new Date(data).toISOString(),
      cargaHoraria: numero(e.cargaHoraria ?? 0, 0, 24, `Dia de aula ${i + 1}`),
      horarioManha,
      horarioTarde,
    };
  });
  const dias = lista.map((e) => diaLocal(e.data));
  if (new Set(dias).size !== dias.length) throw invalido("Há dois dias de aula com a mesma data.");
  return lista.sort((a, b) => a.data.localeCompare(b.data));
}

export function validarTurmaInput(corpo: unknown): TurmaInput {
  const e = (corpo && typeof corpo === "object" ? corpo : {}) as Record<string, unknown>;

  const cursoNome = textoOuNulo(e.cursoNome, 140);
  if (!cursoNome || cursoNome.length < 3) throw invalido("Informe o nome do curso.");
  const tipoCurso = TIPOS_CURSO.includes(e.tipoCurso as CursoTipo) ? (e.tipoCurso as CursoTipo) : "FPR";
  const local = textoOuNulo(e.local, 140);
  if (!local) throw invalido("Informe o local das aulas.");
  const status = STATUS_TURMA.includes(e.status as TurmaStatus) ? (e.status as TurmaStatus) : "mobilizacao";
  const encontros = validarEncontros(e.encontros ?? []);
  const capacidade = numero(e.capacidade, 1, 500, "Número máximo de participantes");
  const minParticipantes =
    e.minParticipantes === null || e.minParticipantes === undefined || e.minParticipantes === ""
      ? null
      : numero(e.minParticipantes, 1, capacidade, "Número mínimo de participantes");
  const somaEncontros = encontros.reduce((s, x) => s + x.cargaHoraria, 0);
  const cargaHoraria =
    e.cargaHoraria === null || e.cargaHoraria === undefined || e.cargaHoraria === "" || Number(e.cargaHoraria) === 0
      ? somaEncontros
      : numero(e.cargaHoraria, 1, 2000, "Carga horária");

  const supervisorNome = textoOuNulo((e.supervisorSenar as Record<string, unknown> | null)?.nome, 120);
  const sicpProjetoId = textoOuNulo(e.sicpProjetoId, 30);
  if (sicpProjetoId && !/^[\w.-]+$/.test(sicpProjetoId)) throw invalido("Código do projeto no SICP: use só números e letras.");

  const prestacao = typeof e.prestacaoEnviadaEm === "string" && e.prestacaoEnviadaEm ? new Date(e.prestacaoEnviadaEm) : null;
  if (prestacao && Number.isNaN(prestacao.getTime())) throw invalido("Data da prestação de contas inválida.");

  return {
    cursoNome,
    tipoCurso,
    eixo: textoOuNulo(e.eixo, 80),
    descricao: textoOuNulo(e.descricao, 600),
    cargaHoraria,
    instrutorNome: textoOuNulo(e.instrutorNome, 120),
    local,
    endereco: textoOuNulo(e.endereco, 200),
    mapsUrl: urlSegura(e.mapsUrl),
    municipio: textoOuNulo(e.municipio, 80) ?? "São José dos Campos",
    encontros,
    capacidade,
    minParticipantes,
    status,
    publicadaNoPortal: e.publicadaNoPortal !== false,
    confirmacaoAutomatica: e.confirmacaoAutomatica === true,
    whatsappGrupoUrl: urlSegura(e.whatsappGrupoUrl),
    supervisorSenar: supervisorNome
      ? { nome: supervisorNome, contato: textoOuNulo((e.supervisorSenar as Record<string, unknown>).contato, 120) ?? "" }
      : null,
    numeroOficio: textoOuNulo(e.numeroOficio, 40),
    sicpProjetoId,
    numeroProjeto: textoOuNulo(e.numeroProjeto, 30),
    prestacaoEnviadaEm: prestacao ? prestacao.toISOString() : null,
  };
}

export async function criarTurma(repo: Repo, corpo: unknown): Promise<Turma> {
  const input = validarTurmaInput(corpo);
  const agora = new Date().toISOString();
  const turma: Turma = {
    id: novoId("turma"),
    sindicatoId: SINDICATO_ID,
    cursoId: slugCurso(input.cursoNome),
    ...input,
    createdAt: agora,
    updatedAt: agora,
  };
  await repo.transaction(async (tx) => {
    tx.putTurma(turma);
  });
  return turma;
}

export async function atualizarTurma(repo: Repo, id: string, corpo: unknown): Promise<Turma> {
  const input = validarTurmaInput(corpo);
  return repo.transaction(async (tx) => {
    const atual = await tx.getTurma(id);
    if (!atual) throw new ErroDeNegocio(404, "Turma não encontrada", "Esta turma não existe mais.");
    const inscricoes = await tx.listInscricoesByTurma(id);
    const cursoId = slugCurso(input.cursoNome);
    const turma: Turma = { ...atual, ...input, cursoId, updatedAt: new Date().toISOString() };

    for (const insc of inscricoes) {
      const percentualFrequencia = calcularFrequencia(turma, insc.presencas);
      const atualizada = { ...insc, cursoId, percentualFrequencia };
      atualizada.aptoCertificado = aptoParaCertificado(atualizada);
      if (atualizada.cursoId !== insc.cursoId || atualizada.percentualFrequencia !== insc.percentualFrequencia || atualizada.aptoCertificado !== insc.aptoCertificado) {
        tx.putInscricao({ ...atualizada, updatedAt: turma.updatedAt });
      }
    }
    tx.putTurma(turma);
    return turma;
  });
}

export async function excluirTurma(repo: Repo, id: string): Promise<void> {
  await repo.transaction(async (tx) => {
    const turma = await tx.getTurma(id);
    if (!turma) return;
    const inscricoes = await tx.listInscricoesByTurma(id);
    if (inscricoes.length > 0) {
      throw new ErroDeNegocio(
        409,
        "Turma com inscrições",
        "Esta turma já tem inscrições. Para não perder o histórico, mude a situação para Cancelada.",
      );
    }
    tx.deleteTurma(id);
  });
}

/* ---------------- Inscrições ---------------- */

function validarPresencas(valor: unknown, turma: Turma): Presenca[] {
  if (!Array.isArray(valor)) throw invalido("Lista de presença inválida.");
  const dias = new Set(turma.encontros.map((e) => diaLocal(e.data)));
  const porDia = new Map<string, Presenca>();
  for (const item of valor) {
    const p = (item ?? {}) as Record<string, unknown>;
    const dia = typeof p.encontroData === "string" ? p.encontroData : "";
    if (!dias.has(dia)) throw invalido("A lista de presença tem um dia que não é desta turma.");
    porDia.set(dia, { encontroData: dia, primeiroPeriodo: p.primeiroPeriodo === true, segundoPeriodo: p.segundoPeriodo === true });
  }
  return [...porDia.values()].sort((a, b) => a.encontroData.localeCompare(b.encontroData));
}

export async function atualizarInscricao(repo: Repo, id: string, corpo: unknown): Promise<Inscricao> {
  const patch = (corpo && typeof corpo === "object" ? corpo : {}) as InscricaoPatch & Record<string, unknown>;
  if (patch.status !== undefined && !STATUS_INSCRICAO.includes(patch.status)) throw invalido("Situação inválida.");

  return repo.transaction(async (tx) => {
    const atual = await tx.getInscricao(id);
    if (!atual) throw new ErroDeNegocio(404, "Inscrição não encontrada", "Esta inscrição não existe mais.");
    const turma = await tx.getTurma(atual.turmaId);
    if (!turma) throw new ErroDeNegocio(404, "Turma não encontrada", "A turma desta inscrição não existe mais.");

    const nova: Inscricao = { ...atual, updatedAt: new Date().toISOString() };
    if (patch.status !== undefined) {
      nova.status = patch.status;
      if (patch.status === "confirmada" && atual.status !== "confirmada") nova.grupoLiberado = true;
    }
    if (typeof patch.documentacaoOk === "boolean") nova.documentacaoOk = patch.documentacaoOk;
    if (typeof patch.grupoLiberado === "boolean") nova.grupoLiberado = patch.grupoLiberado;
    if (typeof patch.evadido === "boolean") nova.evadido = patch.evadido;
    if (typeof patch.aprovadoInstrutor === "boolean") nova.aprovadoInstrutor = patch.aprovadoInstrutor;
    if (patch.observacao !== undefined) nova.observacao = normalizarTextoCurto(patch.observacao, 300);
    if (patch.presencas !== undefined) nova.presencas = validarPresencas(patch.presencas, turma);
    if (nova.evadido) nova.aprovadoInstrutor = false;

    nova.percentualFrequencia = calcularFrequencia(turma, nova.presencas);
    nova.aptoCertificado = aptoParaCertificado(nova);
    tx.putInscricao(nova);
    return nova;
  });
}

function alunoNovo(dados: DadosAluno, consentimento: Aluno["consentimento"], agora: string): Aluno {
  return {
    id: idDoAluno(dados.cpfDigits),
    sindicatoId: SINDICATO_ID,
    nome: dados.nome,
    cpf: dados.cpf,
    dataNascimento: dados.dataNascimento,
    telefone: dados.telefone,
    email: null,
    categoria: dados.categoria,
    municipio: dados.municipio,
    propriedade: dados.propriedade,
    atividadePrincipal: dados.atividadePrincipal,
    associado: dados.associado,
    cursosConcluidos: [],
    consentimento,
    createdAt: agora,
    updatedAt: agora,
  };
}

/** A equipe inscreve o aluno (por telefone, no balcão, pelo WhatsApp). */
export async function inscreverPelaEquipe(repo: Repo, corpo: unknown, hoje = new Date()) {
  const entrada = (corpo && typeof corpo === "object" ? corpo : {}) as Record<string, unknown>;
  const validacao = validarDadosAluno(entrada, { nascimentoObrigatorio: false, hoje });
  if (!validacao.dados) {
    throw new ErroDeNegocio(400, "Verifique os dados", validacao.erros.map((e) => e.mensagem).join(" "), validacao.erros);
  }
  if (entrada.autorizacaoAluno !== true) {
    throw invalido("Confirme que o aluno autorizou o uso dos dados para a inscrição.");
  }
  const turmaId = typeof entrada.turmaId === "string" ? entrada.turmaId : "";
  const dados = validacao.dados;
  const agora = hoje.toISOString();

  return repo.transaction(async (tx) => {
    const turma = await tx.getTurma(turmaId);
    if (!turma) throw new ErroDeNegocio(404, "Turma não encontrada", "Escolha uma turma da lista.");
    if (turma.status === "cancelada" || turma.status === "concluida") {
      throw new ErroDeNegocio(409, "Turma encerrada", "Esta turma já foi concluída ou cancelada.");
    }

    const existente = await tx.findAlunoByCpf(dados.cpfDigits);
    if (existente && existente.dataNascimento && dados.dataNascimento && existente.dataNascimento !== dados.dataNascimento) {
      throw new ErroDeNegocio(409, "Dados não conferem", `Este CPF já está cadastrado (${existente.nome}) com outra data de nascimento.`);
    }
    const doCpf = await tx.listInscricoesByCpf(dados.cpfDigits);
    const doAluno = existente ? await tx.listInscricoesByAluno(existente.id) : [];
    const inscricoesDoAluno = [...new Map([...doCpf, ...doAluno].map((i) => [i.id, i])).values()];
    const turmasRelacionadas = await tx.getTurmas(inscricoesDoAluno.map((i) => i.turmaId));
    const daTurma = await tx.listInscricoesByTurma(turma.id);

    const consentimento = { versao: `equipe:${PRIVACY_POLICY_VERSION}`, aceitoEm: agora };
    const aluno: Aluno = existente
      ? {
          ...existente,
          nome: dados.nome,
          telefone: dados.telefone,
          categoria: dados.categoria,
          municipio: dados.municipio,
          dataNascimento: existente.dataNascimento || dados.dataNascimento,
          consentimento: existente.consentimento ?? consentimento,
          updatedAt: agora,
        }
      : alunoNovo(dados, consentimento, agora);

    const bloqueio = motivoBloqueioInscricao(aluno, turma, inscricoesDoAluno, turmasRelacionadas);
    if (bloqueio) throw new ErroDeNegocio(409, "Inscrição não permitida", bloqueio);

    const status = statusInicialInscricao(turma, turmaTemVaga(turma, daTurma));
    const inscricao: Inscricao = {
      id: novoId("insc"),
      sindicatoId: SINDICATO_ID,
      turmaId: turma.id,
      cursoId: turma.cursoId,
      alunoId: aluno.id,
      alunoNome: aluno.nome,
      cpfSnapshot: aluno.cpf,
      telefoneSnapshot: aluno.telefone,
      categoriaSnapshot: aluno.categoria,
      prioridade: prioridadePorCategoria(aluno.categoria),
      status,
      origem: "sindicato",
      grupoLiberado: status === "confirmada",
      documentacaoOk: false,
      dataInscricao: agora,
      presencas: [],
      percentualFrequencia: 0,
      evadido: false,
      aprovadoInstrutor: false,
      aptoCertificado: false,
      certificadoEmitido: false,
      certificadoId: null,
      certificadoCodigoValidacao: null,
      observacao: null,
      updatedAt: agora,
    };
    tx.putAluno(aluno);
    tx.putInscricao(inscricao);
    return { aluno, inscricao };
  });
}

/* ---------------- Alunos ---------------- */

export async function cadastrarAluno(repo: Repo, corpo: unknown, hoje = new Date()): Promise<Aluno> {
  const validacao = validarDadosAluno((corpo ?? {}) as Record<string, unknown>, { nascimentoObrigatorio: false, hoje });
  if (!validacao.dados) {
    throw new ErroDeNegocio(400, "Verifique os dados", validacao.erros.map((e) => e.mensagem).join(" "), validacao.erros);
  }
  const dados = validacao.dados;
  const agora = hoje.toISOString();
  return repo.transaction(async (tx) => {
    const existente = await tx.findAlunoByCpf(dados.cpfDigits);
    if (existente) throw new ErroDeNegocio(409, "CPF já cadastrado", `Já existe aluno com este CPF: ${existente.nome}.`);
    const aluno = alunoNovo(dados, { versao: `equipe:${PRIVACY_POLICY_VERSION}`, aceitoEm: agora }, agora);
    tx.putAluno(aluno);
    return aluno;
  });
}

/** Importa uma lista (planilha do SENAR). CPF repetido é ignorado; linha inválida volta com o motivo. */
export async function importarAlunos(repo: Repo, corpo: unknown, hoje = new Date()): Promise<ResultadoImportacao> {
  const linhas = Array.isArray((corpo as { alunos?: unknown })?.alunos) ? ((corpo as { alunos: unknown[] }).alunos) : null;
  if (!linhas) throw invalido("Nenhum aluno na planilha.");
  if (linhas.length > 2000) throw invalido("Envie no máximo 2.000 linhas por vez.");

  const resultado: ResultadoImportacao = { criados: 0, ignorados: 0, invalidos: [] };
  const validos: DadosAluno[] = [];
  // Confere também pelo CPF: aluno cadastrado antes pode ter id em outro formato.
  const vistos = new Set((await repo.listAlunos()).map((a) => normalizarCpf(a.cpf)));
  linhas.forEach((linha, i) => {
    const v = validarDadosAluno((linha ?? {}) as Record<string, unknown>, { nascimentoObrigatorio: false, hoje });
    if (!v.dados) {
      resultado.invalidos.push({ linha: i + 2, motivo: v.erros.map((e) => e.mensagem).join(" ") });
      return;
    }
    if (vistos.has(v.dados.cpfDigits)) {
      resultado.ignorados += 1;
      return;
    }
    vistos.add(v.dados.cpfDigits);
    validos.push(v.dados);
  });

  const agora = hoje.toISOString();
  for (let i = 0; i < validos.length; i += 200) {
    const lote = validos.slice(i, i + 200);
    const criados = await repo.transaction(async (tx) => {
      const existentes = new Set((await tx.getAlunos(lote.map((d) => idDoAluno(d.cpfDigits)))).map((a) => a.id));
      let n = 0;
      for (const dados of lote) {
        if (existentes.has(idDoAluno(dados.cpfDigits))) continue;
        tx.putAluno(alunoNovo(dados, { versao: `equipe:${PRIVACY_POLICY_VERSION}`, aceitoEm: agora }, agora));
        n += 1;
      }
      return n;
    });
    resultado.criados += criados;
    resultado.ignorados += lote.length - criados;
  }
  return resultado;
}

/* ---------------- Certificados ---------------- */

/** Primeiros bytes de cada tipo aceito: o arquivo tem que ser o que diz ser. */
const ASSINATURA_DO_TIPO: Record<string, number[]> = {
  "application/pdf": [0x25, 0x50, 0x44, 0x46, 0x2d], // %PDF-
  "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  "image/jpeg": [0xff, 0xd8, 0xff],
};
export const TAMANHO_MAXIMO_ARQUIVO = 700 * 1024;

export async function emitirCertificado(repo: Repo, corpo: unknown): Promise<Certificado> {
  const entrada = (corpo && typeof corpo === "object" ? corpo : {}) as Record<string, unknown>;
  const inscricaoId = typeof entrada.inscricaoId === "string" ? entrada.inscricaoId : "";
  const arquivoBruto = entrada.arquivo as { nome?: unknown; mime?: unknown; base64?: unknown } | null | undefined;

  let arquivo: Arquivo | null = null;
  if (arquivoBruto) {
    const mime = typeof arquivoBruto.mime === "string" ? arquivoBruto.mime : "";
    const assinaturaEsperada = Object.hasOwn(ASSINATURA_DO_TIPO, mime) ? ASSINATURA_DO_TIPO[mime] : null;
    if (!assinaturaEsperada) throw invalido("Envie o certificado em PDF, PNG ou JPG.");
    const base64 = typeof arquivoBruto.base64 === "string" ? arquivoBruto.base64.replace(/^data:[^,]+,/, "") : "";
    const bytes = Buffer.from(base64, "base64");
    const tamanho = bytes.length;
    if (tamanho === 0) throw invalido("O arquivo está vazio.");
    if (tamanho > TAMANHO_MAXIMO_ARQUIVO) throw invalido("O arquivo excede 700 KB. Reduza o tamanho do PDF e tente novamente.");
    if (!assinaturaEsperada.every((byte, i) => bytes[i] === byte)) {
      throw invalido("O arquivo não é um PDF, PNG ou JPG válido. Verifique o arquivo e envie novamente.");
    }
    const nome = (normalizarTextoCurto(arquivoBruto.nome, 120) ?? "certificado.pdf").replace(/[^\w .()-]/g, "_");
    arquivo = { id: novoId("arq"), nome, mime, base64, tamanho, createdAt: new Date().toISOString() };
  }

  return repo.transaction(async (tx) => {
    const insc = await tx.getInscricao(inscricaoId);
    if (!insc) throw new ErroDeNegocio(404, "Inscrição não encontrada", "Esta inscrição não existe mais.");
    if (!insc.aptoCertificado) {
      throw new ErroDeNegocio(409, "Ainda não está apto", "Para emitir o certificado o aluno precisa de 100% de presença e aprovação do instrutor.");
    }
    const turma = await tx.getTurma(insc.turmaId);
    if (!turma) throw new ErroDeNegocio(404, "Turma não encontrada", "A turma desta inscrição não existe mais.");
    const aluno = await tx.getAluno(insc.alunoId);
    const anterior = insc.certificadoId ? await tx.getCertificado(insc.certificadoId) : null;

    const agora = new Date().toISOString();
    const certificado: Certificado = {
      id: anterior?.id ?? novoId("cert"),
      sindicatoId: SINDICATO_ID,
      inscricaoId: insc.id,
      alunoId: insc.alunoId,
      alunoNome: insc.alunoNome,
      cursoId: turma.cursoId,
      cursoNome: turma.cursoNome,
      turmaId: turma.id,
      cargaHoraria: turma.cargaHoraria,
      codigo: anterior?.codigo ?? insc.certificadoCodigoValidacao ?? codigoCertificado(turma.cursoNome, diaLocal(agora).slice(0, 4)),
      arquivoId: arquivo?.id ?? anterior?.arquivoId ?? null,
      fileName: arquivo?.nome ?? anterior?.fileName ?? null,
      emitidoEm: agora,
    };

    if (arquivo) tx.putArquivo(arquivo);
    tx.putCertificado(certificado);
    tx.putInscricao({
      ...insc,
      status: "concluida",
      certificadoEmitido: true,
      certificadoId: certificado.id,
      certificadoCodigoValidacao: certificado.codigo,
      updatedAt: agora,
    });
    if (aluno && !aluno.cursosConcluidos.includes(turma.cursoId)) {
      tx.putAluno({ ...aluno, cursosConcluidos: [...aluno.cursosConcluidos, turma.cursoId], updatedAt: agora });
    }
    return certificado;
  });
}

export const STATUS_INSCRICAO_VALIDOS = STATUS_INSCRICAO;
