import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import {
  initializeFirestore,
  type DocumentData,
  type Firestore,
  type Transaction,
} from "firebase-admin/firestore";
import { normalizarCpf } from "@/lib/business-rules";
import type { Aluno, Arquivo, Certificado, Inscricao, Turma } from "@/lib/types";
import { valorColado } from "@/lib/valor-colado";
import type { Repo, Tx } from "./repo";

const COLECOES = {
  turmas: "turmas",
  inscricoes: "inscricoes",
  alunos: "alunos",
  certificados: "certificados",
  arquivos: "arquivos",
  tentativas: "tentativas",
} as const;

const NOME_APP = "guava-campo-admin";

type Credenciais = { projectId: string; clientEmail: string; privateKey: string };

/** Troca quebras de linha reais dentro de textos do JSON por \n (acontece ao colar a chave). */
function escaparQuebrasEmTextos(json: string): string {
  let saida = "";
  let emTexto = false;
  let escapando = false;
  for (const c of json) {
    if (emTexto && !escapando && (c === "\n" || c === "\r")) {
      if (c === "\n") saida += "\\n";
      continue;
    }
    saida += c;
    if (escapando) escapando = false;
    else if (c === "\\") escapando = emTexto;
    else if (c === '"') emTexto = !emTexto;
  }
  return saida;
}

/**
 * Lê o JSON da conta de serviço como foi colado no Netlify. Aceita também os
 * jeitos comuns de colar errado: entre aspas, como texto JSON escapado, com
 * quebras de linha reais na chave privada, ou em base64.
 */
function interpretarChave(bruto: string): unknown {
  let texto = bruto.trim();
  const aspas = texto[0];
  if ((aspas === "'" || aspas === '"') && texto.endsWith(aspas) && texto.length > 1) {
    if (aspas === '"') {
      try {
        const desembrulhado: unknown = JSON.parse(texto);
        if (typeof desembrulhado === "string") return interpretarChave(desembrulhado);
      } catch {
        /* não era texto JSON: tira só as aspas */
      }
    }
    texto = texto.slice(1, -1).trim();
  }
  if (!texto.startsWith("{")) texto = Buffer.from(texto, "base64").toString("utf8").trim();
  try {
    return JSON.parse(texto);
  } catch (erro) {
    const corrigido = escaparQuebrasEmTextos(texto);
    if (corrigido === texto) throw erro;
    return JSON.parse(corrigido);
  }
}

function lerCredenciais(): Credenciais {
  const dados = (interpretarChave(process.env.FIREBASE_SERVICE_ACCOUNT ?? "") ?? {}) as {
    project_id?: string;
    client_email?: string;
    private_key?: string;
  };
  if (!dados.project_id || !dados.client_email || !dados.private_key) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT incompleta: faltam project_id, client_email ou private_key.");
  }
  return {
    projectId: dados.project_id,
    clientEmail: dados.client_email,
    privateKey: dados.private_key.replace(/\\n/g, "\n"),
  };
}

/** Projeto do Firebase usado no login da equipe: o da configuração pública ou o da chave. */
export function projetoDoFirebase(): string | null {
  const publico = valorColado(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID);
  if (publico) return publico;
  try {
    return lerCredenciais().projectId;
  } catch {
    return null;
  }
}

type Globais = { __guavaFirestore?: Firestore };
const globais = globalThis as Globais;

export function appAdmin(): App {
  const existente = getApps().find((app) => app.name === NOME_APP);
  if (existente) return existente;
  const credenciais = lerCredenciais();
  return initializeApp({ credential: cert(credenciais), projectId: credenciais.projectId }, NOME_APP);
}

function firestore(): Firestore {
  if (globais.__guavaFirestore) return globais.__guavaFirestore;
  const app = appAdmin();
  const ajustes = { preferRest: true, ignoreUndefinedProperties: true };
  const banco = process.env.FIRESTORE_DATABASE_ID?.trim();
  const db = banco ? initializeFirestore(app, ajustes, banco) : initializeFirestore(app, ajustes);
  globais.__guavaFirestore = db;
  return db;
}

export type DiagnosticoDoBanco = {
  credencial: "ok" | "ausente" | "invalida";
  banco: "ok" | "falhou" | "nao_verificado";
  /** Código do erro (ex.: app/invalid-credential, 5, PERMISSION_DENIED). Nunca a mensagem nem valores. */
  codigo?: string;
  /** Só com a chave inválida: o formato do que foi colado, sem nenhum trecho do conteúdo. */
  formato?: FormatoDaChave;
};

type FormatoDaChave = {
  caracteres: number;
  comecaCom: "chave" | "aspas" | "outro";
  terminaCom: "chave" | "aspas" | "outro";
  /** Posição do primeiro caractere que impediu a leitura do JSON. */
  posicaoDoErro?: number;
};

function bordaDaChave(c: string | undefined): FormatoDaChave["comecaCom"] {
  if (c === "{" || c === "}") return "chave";
  if (c === '"' || c === "'") return "aspas";
  return "outro";
}

function formatoDaChave(erro: unknown): FormatoDaChave {
  const bruto = (process.env.FIREBASE_SERVICE_ACCOUNT ?? "").trim();
  const posicao = erro instanceof SyntaxError ? erro.message.match(/position (\d+)/)?.[1] : undefined;
  return {
    caracteres: bruto.length,
    comecaCom: bordaDaChave(bruto[0]),
    terminaCom: bordaDaChave(bruto[bruto.length - 1]),
    ...(posicao ? { posicaoDoErro: Number(posicao) } : {}),
  };
}

function codigoDoErro(erro: unknown): string {
  const codigo = (erro as { code?: unknown } | null)?.code;
  if (typeof codigo === "string" || typeof codigo === "number") return String(codigo).slice(0, 60);
  return erro instanceof SyntaxError ? "json" : "desconhecido";
}

/** Confere se a chave do Firebase é aceita e se o banco responde, sem expor valores. */
export async function diagnosticarBanco(): Promise<DiagnosticoDoBanco> {
  if (!process.env.FIREBASE_SERVICE_ACCOUNT?.trim()) return { credencial: "ausente", banco: "nao_verificado" };
  let db: Firestore;
  try {
    db = firestore();
  } catch (erro) {
    return { credencial: "invalida", banco: "nao_verificado", codigo: codigoDoErro(erro), formato: formatoDaChave(erro) };
  }
  try {
    await db.collection(COLECOES.turmas).limit(1).get();
    return { credencial: "ok", banco: "ok" };
  } catch (erro) {
    return { credencial: "ok", banco: "falhou", codigo: codigoDoErro(erro) };
  }
}

/* Campos auxiliares só para consulta (não fazem parte do tipo). */
function semAuxiliares<T>(dados: DocumentData | undefined): T | null {
  if (!dados) return null;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { cpfDigits, ...resto } = dados;
  return resto as T;
}

function comCpf<T extends { cpf?: string; cpfSnapshot?: string }>(item: T) {
  return { ...item, cpfDigits: normalizarCpf(item.cpf ?? item.cpfSnapshot ?? "") };
}

class FirestoreTx implements Tx {
  private readonly escritas: ((t: Transaction) => void)[] = [];

  constructor(
    private readonly db: Firestore,
    private readonly t: Transaction,
  ) {}

  private ref(colecao: string, id: string) {
    return this.db.collection(colecao).doc(id);
  }

  async getTurma(id: string) {
    const snap = await this.t.get(this.ref(COLECOES.turmas, id));
    return semAuxiliares<Turma>(snap.data());
  }

  async getTurmas(ids: string[]) {
    const unicos = [...new Set(ids)];
    if (unicos.length === 0) return [];
    const snaps = await this.t.getAll(...unicos.map((id) => this.ref(COLECOES.turmas, id)));
    return snaps.map((s) => semAuxiliares<Turma>(s.data())).filter((t): t is Turma => t !== null);
  }

  async getAluno(id: string) {
    const snap = await this.t.get(this.ref(COLECOES.alunos, id));
    return semAuxiliares<Aluno>(snap.data());
  }

  async getAlunos(ids: string[]) {
    const unicos = [...new Set(ids)];
    if (unicos.length === 0) return [];
    const snaps = await this.t.getAll(...unicos.map((id) => this.ref(COLECOES.alunos, id)));
    return snaps.map((s) => semAuxiliares<Aluno>(s.data())).filter((a): a is Aluno => a !== null);
  }

  async findAlunoByCpf(cpfDigits: string) {
    const snap = await this.t.get(this.db.collection(COLECOES.alunos).where("cpfDigits", "==", cpfDigits).limit(1));
    return snap.empty ? null : semAuxiliares<Aluno>(snap.docs[0].data());
  }

  async getInscricao(id: string) {
    const snap = await this.t.get(this.ref(COLECOES.inscricoes, id));
    return semAuxiliares<Inscricao>(snap.data());
  }

  async getCertificado(id: string) {
    const snap = await this.t.get(this.ref(COLECOES.certificados, id));
    return semAuxiliares<Certificado>(snap.data());
  }

  async listInscricoesByTurma(turmaId: string) {
    const snap = await this.t.get(this.db.collection(COLECOES.inscricoes).where("turmaId", "==", turmaId));
    return snap.docs.map((d) => semAuxiliares<Inscricao>(d.data())!);
  }

  async listInscricoesByAluno(alunoId: string) {
    const snap = await this.t.get(this.db.collection(COLECOES.inscricoes).where("alunoId", "==", alunoId));
    return snap.docs.map((d) => semAuxiliares<Inscricao>(d.data())!);
  }

  async listInscricoesByCpf(cpfDigits: string) {
    const snap = await this.t.get(this.db.collection(COLECOES.inscricoes).where("cpfDigits", "==", cpfDigits));
    return snap.docs.map((d) => semAuxiliares<Inscricao>(d.data())!);
  }

  putTurma(turma: Turma) {
    this.escritas.push((t) => t.set(this.ref(COLECOES.turmas, turma.id), turma));
  }
  deleteTurma(id: string) {
    this.escritas.push((t) => t.delete(this.ref(COLECOES.turmas, id)));
  }
  putAluno(aluno: Aluno) {
    this.escritas.push((t) => t.set(this.ref(COLECOES.alunos, aluno.id), comCpf(aluno)));
  }
  putInscricao(inscricao: Inscricao) {
    this.escritas.push((t) => t.set(this.ref(COLECOES.inscricoes, inscricao.id), comCpf(inscricao)));
  }
  putCertificado(certificado: Certificado) {
    this.escritas.push((t) => t.set(this.ref(COLECOES.certificados, certificado.id), certificado));
  }
  putArquivo(arquivo: Arquivo) {
    this.escritas.push((t) => t.set(this.ref(COLECOES.arquivos, arquivo.id), arquivo));
  }

  /** O Firestore exige todas as leituras antes das gravações. */
  gravar() {
    for (const escrita of this.escritas) escrita(this.t);
  }
}

export class FirestoreRepo implements Repo {
  readonly tipo = "firestore" as const;
  private readonly db = firestore();

  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    return this.db.runTransaction(async (t) => {
      const tx = new FirestoreTx(this.db, t);
      const resultado = await fn(tx);
      tx.gravar();
      return resultado;
    });
  }

  private async listar<T>(colecao: string): Promise<T[]> {
    const snap = await this.db.collection(colecao).get();
    return snap.docs.map((d) => semAuxiliares<T>(d.data())!);
  }

  private async porCampo<T>(colecao: string, campo: string, valor: string): Promise<T[]> {
    const snap = await this.db.collection(colecao).where(campo, "==", valor).get();
    return snap.docs.map((d) => semAuxiliares<T>(d.data())!);
  }

  private async porId<T>(colecao: string, id: string): Promise<T | null> {
    const snap = await this.db.collection(colecao).doc(id).get();
    return semAuxiliares<T>(snap.data());
  }

  listTurmas() {
    return this.listar<Turma>(COLECOES.turmas);
  }
  getTurma(id: string) {
    return this.porId<Turma>(COLECOES.turmas, id);
  }
  listInscricoes() {
    return this.listar<Inscricao>(COLECOES.inscricoes);
  }
  listInscricoesByTurma(turmaId: string) {
    return this.porCampo<Inscricao>(COLECOES.inscricoes, "turmaId", turmaId);
  }
  listInscricoesByAluno(alunoId: string) {
    return this.porCampo<Inscricao>(COLECOES.inscricoes, "alunoId", alunoId);
  }
  listAlunos() {
    return this.listar<Aluno>(COLECOES.alunos);
  }
  getAluno(id: string) {
    return this.porId<Aluno>(COLECOES.alunos, id);
  }
  async findAlunoByCpf(cpfDigits: string) {
    const lista = await this.porCampo<Aluno>(COLECOES.alunos, "cpfDigits", cpfDigits);
    return lista[0] ?? null;
  }
  listCertificados() {
    return this.listar<Certificado>(COLECOES.certificados);
  }
  listCertificadosByAluno(alunoId: string) {
    return this.porCampo<Certificado>(COLECOES.certificados, "alunoId", alunoId);
  }
  getCertificado(id: string) {
    return this.porId<Certificado>(COLECOES.certificados, id);
  }
  getArquivo(id: string) {
    return this.porId<Arquivo>(COLECOES.arquivos, id);
  }

  async registrarTentativa(chave: string, limite: number, janelaMs: number) {
    const ref = this.db.collection(COLECOES.tentativas).doc(chave);
    return this.db.runTransaction(async (t) => {
      const snap = await t.get(ref);
      const agora = Date.now();
      const atual = snap.data() as { contagem: number; expiraEm: number } | undefined;
      if (!atual || atual.expiraEm <= agora) {
        // "apagarEm" permite configurar uma política de TTL no Firestore.
        t.set(ref, { contagem: 1, expiraEm: agora + janelaMs, apagarEm: new Date(agora + janelaMs) });
        return true;
      }
      t.update(ref, { contagem: atual.contagem + 1 });
      return atual.contagem + 1 <= limite;
    });
  }
}
