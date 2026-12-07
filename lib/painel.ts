/**
 * Regras de apresentação do painel do sindicato: situação das turmas,
 * pendências do dia, quadro de frequência do SICP e planilhas.
 * Funções puras (sem navegador), para poder testar.
 */

import {
  FREQUENCIA_MINIMA,
  STATUS_OCUPA_VAGA,
  STATUS_TURMA_ABERTA,
  encontrosOrdenados,
  periodosDoEncontro,
  prestacaoEmAberto,
  primeiroDia,
  ultimoDia,
  vagasRestantes,
  type PrazoPrestacao,
} from "./business-rules";
import { diaLocal, diaParaBr, diasEntre, formatDateTime } from "./dates";
import { diasPorExtenso, horarioDoDia, plural, primeiroNome } from "./format";
import type { TurmaInput } from "./api-types";
import type { Celula } from "./planilha";
import {
  inscricaoStatusLabels,
  turmaStatusLabels,
  type Aluno,
  type CategoriaAluno,
  type Encontro,
  type Inscricao,
  type InscricaoStatus,
  type Turma,
  type TurmaStatus,
} from "./types";

export type Tom = "verde" | "amarelo" | "vermelho" | "cinza" | "azul";

export const categoriaCurta: Record<CategoriaAluno, string> = {
  produtor: "Produtor",
  trabalhador: "Trabalhador",
  familiar: "Familiar",
};

/** Texto para busca: minúsculo e sem acento. */
export function paraBusca(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/** Confere se o termo aparece no texto (ignora acento; CPF e telefone também pelos números). */
export function combina(termo: string, ...campos: (string | null | undefined)[]): boolean {
  const t = paraBusca(termo);
  if (!t) return true;
  const presentes = campos.filter((c): c is string => Boolean(c));
  if (paraBusca(presentes.join(" ")).includes(t)) return true;
  const digitos = t.replace(/\D/g, "");
  return digitos.length >= 3 && digitos.length === t.replace(/[\s.\-()/]/g, "").length
    ? presentes.some((c) => c.replace(/\D/g, "").includes(digitos))
    : false;
}

/* ---------------- Inscrições ---------------- */

/** Quem entra no quadro de frequência do SICP. */
export const STATUS_PARTICIPANTE: readonly InscricaoStatus[] = ["confirmada", "concluida", "reprovada"];

export const tomDaInscricao: Record<InscricaoStatus, Tom> = {
  pendente: "amarelo",
  confirmada: "verde",
  lista_espera: "azul",
  concluida: "verde",
  reprovada: "vermelho",
  desistente: "cinza",
};

export function ordenarPorNome<T extends { alunoNome: string }>(lista: T[]): T[] {
  return [...lista].sort((a, b) => a.alunoNome.localeCompare(b.alunoNome, "pt-BR"));
}

export function daTurma(turmaId: string, inscricoes: Inscricao[]): Inscricao[] {
  return inscricoes.filter((i) => i.turmaId === turmaId);
}

export function participantes(inscricoes: Inscricao[]): Inscricao[] {
  return ordenarPorNome(inscricoes.filter((i) => STATUS_PARTICIPANTE.includes(i.status)));
}

export function contarStatus(inscricoes: Inscricao[]): Record<InscricaoStatus, number> {
  const contagem: Record<InscricaoStatus, number> = {
    pendente: 0,
    confirmada: 0,
    lista_espera: 0,
    concluida: 0,
    reprovada: 0,
    desistente: 0,
  };
  for (const i of inscricoes) contagem[i.status] += 1;
  return contagem;
}

export function ocupadas(inscricoes: Inscricao[]): number {
  return inscricoes.filter((i) => STATUS_OCUPA_VAGA.includes(i.status)).length;
}

/* ---------------- Turmas ---------------- */

export const tomDaTurma: Record<TurmaStatus, Tom> = {
  mobilizacao: "azul",
  solicitada: "amarelo",
  confirmada: "verde",
  em_andamento: "verde",
  concluida: "cinza",
  cancelada: "vermelho",
};

/**
 * Situação para mostrar no painel. Turma confirmada passa sozinha para
 * "em andamento" no primeiro dia e para "concluída" depois do último,
 * sem a equipe precisar mudar à mão.
 */
export function statusEfetivo(turma: Turma, hoje: Date = new Date()): TurmaStatus {
  if (turma.status !== "confirmada" && turma.status !== "em_andamento") return turma.status;
  const inicio = primeiroDia(turma);
  const fim = ultimoDia(turma);
  const dia = diaLocal(hoje);
  if (fim && dia > fim) return "concluida";
  if (inicio && dia >= inicio) return "em_andamento";
  return turma.status;
}

export function rotuloDaTurma(turma: Turma, hoje: Date = new Date()): { tom: Tom; texto: string } {
  const status = statusEfetivo(turma, hoje);
  return { tom: tomDaTurma[status], texto: turmaStatusLabels[status] };
}

export type GrupoDeTurmas = "proximas" | "andamento" | "concluidas" | "canceladas";

export function grupoDaTurma(turma: Turma, hoje: Date = new Date()): GrupoDeTurmas {
  const status = statusEfetivo(turma, hoje);
  if (status === "cancelada") return "canceladas";
  if (status === "concluida") return "concluidas";
  if (status === "em_andamento") return "andamento";
  return "proximas";
}

/** Próximas primeiro (pela data de início); concluídas da mais recente para a mais antiga. */
export function ordenarTurmas(turmas: Turma[], hoje: Date = new Date()): Turma[] {
  const peso: Record<GrupoDeTurmas, number> = { andamento: 0, proximas: 1, concluidas: 2, canceladas: 3 };
  return [...turmas].sort((a, b) => {
    const ga = grupoDaTurma(a, hoje);
    const gb = grupoDaTurma(b, hoje);
    if (ga !== gb) return peso[ga] - peso[gb];
    const ia = primeiroDia(a) ?? "9999";
    const ib = primeiroDia(b) ?? "9999";
    return ga === "concluidas" || ga === "canceladas" ? ib.localeCompare(ia) : ia.localeCompare(ib);
  });
}

/** Os campos editáveis de uma turma, no formato que a API recebe. */
export function turmaParaInput(turma: Turma, mudancas: Partial<TurmaInput> = {}): TurmaInput {
  return {
    cursoNome: turma.cursoNome,
    tipoCurso: turma.tipoCurso,
    eixo: turma.eixo,
    descricao: turma.descricao,
    cargaHoraria: turma.cargaHoraria,
    instrutorNome: turma.instrutorNome,
    local: turma.local,
    endereco: turma.endereco,
    mapsUrl: turma.mapsUrl,
    municipio: turma.municipio,
    encontros: turma.encontros,
    capacidade: turma.capacidade,
    minParticipantes: turma.minParticipantes,
    status: turma.status,
    publicadaNoPortal: turma.publicadaNoPortal,
    confirmacaoAutomatica: turma.confirmacaoAutomatica,
    whatsappGrupoUrl: turma.whatsappGrupoUrl,
    supervisorSenar: turma.supervisorSenar,
    numeroOficio: turma.numeroOficio,
    sicpProjetoId: turma.sicpProjetoId,
    numeroProjeto: turma.numeroProjeto,
    prestacaoEnviadaEm: turma.prestacaoEnviadaEm,
    ...mudancas,
  };
}

/* ---------------- Prestação de contas ---------------- */

export function textoDoPrazo(prazo: PrazoPrestacao): { tom: Tom; texto: string } {
  const n = prazo.diasRestantes;
  switch (prazo.situacao) {
    case "enviada":
      return { tom: "verde", texto: "Prestação enviada" };
    case "vencido":
      return { tom: "vermelho", texto: `Venceu há ${plural(-n, "dia", "dias")}` };
    case "urgente":
      return { tom: "vermelho", texto: n === 0 ? "Vence hoje" : n === 1 ? "Vence amanhã" : `Vence em ${n} dias` };
    case "atencao":
      return { tom: "amarelo", texto: `Vence em ${n} dias` };
    default:
      return { tom: "cinza", texto: `Vence em ${n} dias` };
  }
}

/* ---------------- Frequência ---------------- */

export interface DiaDeAula {
  dia: string;
  encontro: Encontro;
  periodos: 1 | 2;
}

export function diasDeAula(turma: Pick<Turma, "encontros">): DiaDeAula[] {
  return encontrosOrdenados(turma.encontros).map((encontro) => ({
    dia: diaLocal(encontro.data),
    encontro,
    periodos: periodosDoEncontro(encontro),
  }));
}

/** Dias em que a presença já foi lançada para a turma. */
export function diasLancados(lista: Inscricao[]): Set<string> {
  return new Set(lista.flatMap((i) => i.presencas.map((p) => p.encontroData)));
}

/** Dias de aula anteriores a hoje que ainda estão sem presença lançada. */
export function diasSemFrequencia(turma: Turma, lista: Inscricao[], hoje: Date = new Date()): string[] {
  if (lista.length === 0) return [];
  const lancados = diasLancados(lista);
  const dia = diaLocal(hoje);
  return diasDeAula(turma)
    .map((d) => d.dia)
    .filter((d) => d < dia && !lancados.has(d));
}

/** Números do quadro de frequência e aprovação, com os nomes usados no SICP. */
export function quadroDaTurma(turma: Turma, inscricoes: Inscricao[]) {
  const lista = participantes(daTurma(turma.id, inscricoes));
  const aprovados = lista.filter((i) => i.aptoCertificado).length;
  return {
    previstos: turma.capacidade,
    inscritos: lista.length,
    aprovados,
    reprovados: lista.length - aprovados,
    evadidos: lista.filter((i) => i.evadido).length,
  };
}

export function situacaoDoCertificado(insc: Inscricao, cursoTerminou: boolean): { tom: Tom; texto: string } {
  if (insc.certificadoEmitido) return { tom: "verde", texto: "Certificado emitido" };
  if (insc.evadido) return { tom: "cinza", texto: "Evadido ou desligado" };
  if (insc.percentualFrequencia < FREQUENCIA_MINIMA) {
    return cursoTerminou
      ? { tom: "vermelho", texto: `Frequência de ${insc.percentualFrequencia}%` }
      : { tom: "cinza", texto: "Curso em andamento" };
  }
  if (!insc.aprovadoInstrutor) return { tom: "amarelo", texto: "Falta a aprovação do instrutor" };
  return { tom: "amarelo", texto: "Pronto para emitir" };
}

/* ---------------- Mensagens de WhatsApp ---------------- */

/** Abertura de toda mensagem enviada pela equipe: "Olá, Maria. Esta é uma mensagem do Sindicato Rural…". */
export function saudacaoDoSindicato(nomeCompleto: string): string {
  return `Olá, ${primeiroNome(nomeCompleto)}. Esta é uma mensagem do Sindicato Rural de São José dos Campos.`;
}

export function mensagemParaAluno(insc: Inscricao, turma: Turma, enderecoDoSite?: string): string {
  const saudacao = saudacaoDoSindicato(insc.alunoNome);
  const quando = diasPorExtenso(turma.encontros);
  // Texto para copiar e colar no WhatsApp: espaços comuns, sem os não separáveis da tela.
  const horario = horarioDoDia(turma.encontros)?.replace(/\u00a0/g, " ") ?? null;
  const onde = [turma.local, turma.endereco].filter(Boolean).join(", ");
  const download = enderecoDoSite
    ? `Para fazer o download, acesse ${enderecoDoSite}/minhas-inscricoes.`
    : "O download pode ser feito no site, em “Minhas inscrições”.";

  switch (insc.status) {
    case "confirmada":
      return [
        saudacao,
        `Sua vaga no curso ${turma.cursoNome} está confirmada.`,
        `Datas: ${quando}${horario ? `, das ${horario}` : ""}.`,
        `Local: ${onde}.`,
        turma.whatsappGrupoUrl ? `Grupo da turma: ${turma.whatsappGrupoUrl}` : null,
        "Para receber o certificado, é obrigatória a presença em todas as aulas, nos períodos da manhã e da tarde.",
      ]
        .filter(Boolean)
        .join("\n");
    case "pendente":
      return `${saudacao} Recebemos sua inscrição no curso ${turma.cursoNome} (${quando}). A confirmação da vaga será enviada por este canal.`;
    case "lista_espera":
      return `${saudacao} As vagas do curso ${turma.cursoNome} estão preenchidas e sua inscrição está na lista de espera. Em caso de desistência, entraremos em contato por este canal.`;
    case "concluida":
      return `${saudacao} Seu certificado do curso ${turma.cursoNome} está disponível. ${download}`;
    default:
      return `${saudacao} Entramos em contato a respeito do curso ${turma.cursoNome}.`;
  }
}

/* ---------------- Pendências da tela inicial ---------------- */

export interface Pendencia {
  id: string;
  tom: "vermelho" | "amarelo" | "azul";
  titulo: string;
  texto: string;
  href: string;
  acao: string;
  /** Desempate: menor aparece antes. */
  ordem: number;
}

const PESO_TOM: Record<Pendencia["tom"], number> = { vermelho: 0, amarelo: 1, azul: 2 };

function quandoComeca(dias: number): string {
  if (dias === 0) return "início hoje";
  if (dias === 1) return "início amanhã";
  return `início em ${dias} dias`;
}

/** O que a equipe precisa resolver, do mais urgente para o menos. */
export function pendencias(turmas: Turma[], inscricoes: Inscricao[], hoje: Date = new Date()): Pendencia[] {
  const lista: Pendencia[] = [];
  const dia = diaLocal(hoje);

  for (const turma of turmas) {
    if (turma.status === "cancelada") continue;
    const base = `/sindicato/turmas/${encodeURIComponent(turma.id)}`;
    const daQui = daTurma(turma.id, inscricoes);
    const presentes = participantes(daQui);
    const nome = turma.cursoNome;

    const prazo = prestacaoEmAberto(turma, hoje);
    if (prazo) {
      const vencido = prazo.situacao === "vencido";
      lista.push({
        id: `prestacao-${turma.id}`,
        tom: vencido || prazo.situacao === "urgente" ? "vermelho" : prazo.situacao === "atencao" ? "amarelo" : "azul",
        titulo: vencido ? "Prestação de contas vencida" : `Prestação de contas: ${textoDoPrazo(prazo).texto.toLowerCase()}`,
        texto: vencido
          ? `${nome}. O prazo venceu em ${diaParaBr(prazo.prazo)}; o SICP permanece bloqueado até o envio.`
          : `${nome}. Prazo: ${diaParaBr(prazo.prazo)}.`,
        href: `${base}?aba=prestacao`,
        acao: "Abrir prestação",
        ordem: prazo.diasRestantes,
      });
    }

    if (statusEfetivo(turma, hoje) !== "mobilizacao" && turma.status !== "solicitada") {
      const semFrequencia = diasSemFrequencia(turma, presentes, hoje);
      if (semFrequencia.length > 0) {
        lista.push({
          id: `frequencia-${turma.id}`,
          tom: "amarelo",
          titulo:
            semFrequencia.length === 1
              ? `Lançar a presença de ${diaParaBr(semFrequencia[0]).slice(0, 5)}`
              : `Lançar a presença de ${semFrequencia.length} dias de aula`,
          texto: nome,
          href: `${base}?aba=frequencia`,
          acao: "Lançar presença",
          ordem: 0,
        });
      }
    }

    const paraEmitir = presentes.filter((i) => i.aptoCertificado && !i.certificadoEmitido).length;
    if (paraEmitir > 0) {
      lista.push({
        id: `certificados-${turma.id}`,
        tom: "amarelo",
        titulo: `${plural(paraEmitir, "certificado", "certificados")} para emitir`,
        texto: nome,
        href: `${base}?aba=certificados`,
        acao: "Emitir certificados",
        ordem: 1,
      });
    }

    const pendentes = daQui.filter((i) => i.status === "pendente").length;
    if (pendentes > 0) {
      lista.push({
        id: `pendentes-${turma.id}`,
        tom: "amarelo",
        titulo: `${plural(pendentes, "inscrição", "inscrições")} para confirmar`,
        texto: nome,
        href: base,
        acao: "Ver inscritos",
        ordem: 2,
      });
    }

    const aberta = STATUS_TURMA_ABERTA.includes(statusEfetivo(turma, hoje));
    const espera = daQui.filter((i) => i.status === "lista_espera").length;
    if (aberta && espera > 0 && vagasRestantes(turma, daQui) > 0) {
      lista.push({
        id: `espera-${turma.id}`,
        tom: "azul",
        titulo: `Vaga disponível e ${plural(espera, "pessoa", "pessoas")} na lista de espera`,
        texto: nome,
        href: base,
        acao: "Convocar da lista",
        ordem: 3,
      });
    }

    const inicio = primeiroDia(turma);
    if (aberta && inicio && turma.minParticipantes) {
      const faltam = diasEntre(dia, inicio);
      const vagasOcupadas = ocupadas(daQui);
      if (faltam >= 0 && faltam <= 14 && vagasOcupadas < turma.minParticipantes) {
        lista.push({
          id: `minimo-${turma.id}`,
          tom: "amarelo",
          titulo: `Faltam ${plural(turma.minParticipantes - vagasOcupadas, "inscrito", "inscritos")} para o mínimo`,
          texto: `${nome}, ${quandoComeca(faltam)}.`,
          href: base,
          acao: "Ver turma",
          ordem: faltam,
        });
      }
    }
  }

  return lista.sort((a, b) => PESO_TOM[a.tom] - PESO_TOM[b.tom] || a.ordem - b.ordem);
}

/* ---------------- Planilhas ---------------- */

const simNao = (v: boolean) => (v ? "Sim" : "Não");

export function alunosPorId(alunos: Aluno[]): Map<string, Aluno> {
  return new Map(alunos.map((a) => [a.id, a]));
}

/** Lista de inscritos, com os dados que o SICP pede para cadastrar o participante. */
export function planilhaDeInscritos(turma: Turma, inscricoes: Inscricao[], alunos: Aluno[]): Celula[][] {
  const porId = alunosPorId(alunos);
  return [
    ["Nome", "CPF", "Nascimento", "Telefone", "Categoria", "Cidade", "Situação", "Origem", "Inscrito em", "Curso"],
    ...ordenarPorNome(daTurma(turma.id, inscricoes)).map((i) => {
      const aluno = porId.get(i.alunoId);
      return [
        i.alunoNome,
        i.cpfSnapshot,
        aluno?.dataNascimento ? diaParaBr(aluno.dataNascimento) : "",
        i.telefoneSnapshot,
        categoriaCurta[i.categoriaSnapshot],
        aluno?.municipio ?? "",
        inscricaoStatusLabels[i.status],
        i.origem === "site" ? "Site" : "Sindicato",
        formatDateTime(i.dataInscricao),
        turma.cursoNome,
      ];
    }),
  ];
}

/** Quadro de frequência e aprovação, no formato do SICP: 1º e 2º período de cada dia. */
export function planilhaDoQuadro(turma: Turma, inscricoes: Inscricao[]): Celula[][] {
  const dias = diasDeAula(turma);
  const cabecalho: string[] = ["Nome", "CPF"];
  for (const d of dias) {
    const data = diaParaBr(d.dia).slice(0, 5);
    cabecalho.push(`${data} 1º período`);
    if (d.periodos === 2) cabecalho.push(`${data} 2º período`);
  }
  cabecalho.push("% de presença", "Evadido", "Aprovado", "Certificado");

  const linhas = participantes(daTurma(turma.id, inscricoes)).map((i) => {
    const linha: Celula[] = [i.alunoNome, i.cpfSnapshot];
    for (const d of dias) {
      const p = i.presencas.find((x) => x.encontroData === d.dia);
      linha.push(p ? simNao(p.primeiroPeriodo) : "");
      if (d.periodos === 2) linha.push(p ? simNao(p.segundoPeriodo) : "");
    }
    linha.push(`${i.percentualFrequencia}%`, simNao(i.evadido), simNao(i.aptoCertificado), i.certificadoCodigoValidacao ?? "");
    return linha;
  });
  return [cabecalho, ...linhas];
}

export function planilhaDeAlunos(alunos: Aluno[], inscricoes: Inscricao[]): Celula[][] {
  return [
    ["Nome", "CPF", "Nascimento", "Telefone", "Categoria", "Cidade", "Propriedade", "Atividade", "Associado", "Cursos concluídos", "Inscrições", "Cadastrado em"],
    ...[...alunos]
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
      .map((a) => {
        const doAluno = inscricoes.filter((i) => i.alunoId === a.id);
        return [
          a.nome,
          a.cpf,
          a.dataNascimento ? diaParaBr(a.dataNascimento) : "",
          a.telefone,
          categoriaCurta[a.categoria],
          a.municipio,
          a.propriedade ?? "",
          a.atividadePrincipal ?? "",
          simNao(a.associado),
          doAluno.filter((i) => i.status === "concluida").length,
          doAluno.length,
          formatDateTime(a.createdAt),
        ];
      }),
  ];
}

/** Nome de arquivo sem acento e sem espaço: "quadro-horticultura-organica.csv". */
export function nomeDeArquivo(prefixo: string, texto: string): string {
  const slug = texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
  return `${prefixo}-${slug || "turma"}.csv`;
}
