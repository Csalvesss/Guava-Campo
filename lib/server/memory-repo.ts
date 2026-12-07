import { normalizarCpf } from "@/lib/business-rules";
import type { Aluno, Arquivo, Certificado, Inscricao, Turma } from "@/lib/types";
import type { Repo, Tx } from "./repo";

export interface EstadoMemoria {
  turmas: Turma[];
  inscricoes: Inscricao[];
  alunos: Aluno[];
  certificados: Certificado[];
  arquivos: Arquivo[];
}

const copia = <T>(valor: T): T => structuredClone(valor);

type Gravacao =
  | { tipo: "turma"; valor: Turma }
  | { tipo: "turma-excluir"; id: string }
  | { tipo: "aluno"; valor: Aluno }
  | { tipo: "inscricao"; valor: Inscricao }
  | { tipo: "certificado"; valor: Certificado }
  | { tipo: "arquivo"; valor: Arquivo };

function upsert<T extends { id: string }>(lista: T[], item: T) {
  const i = lista.findIndex((x) => x.id === item.id);
  if (i >= 0) lista[i] = item;
  else lista.push(item);
}

class MemoryTx implements Tx {
  readonly gravacoes: Gravacao[] = [];
  constructor(private readonly estado: EstadoMemoria) {}

  async getTurma(id: string) {
    const t = this.estado.turmas.find((x) => x.id === id);
    return t ? copia(t) : null;
  }
  async getTurmas(ids: string[]) {
    return this.estado.turmas.filter((t) => ids.includes(t.id)).map(copia);
  }
  async getAluno(id: string) {
    const a = this.estado.alunos.find((x) => x.id === id);
    return a ? copia(a) : null;
  }
  async getAlunos(ids: string[]) {
    return this.estado.alunos.filter((a) => ids.includes(a.id)).map(copia);
  }
  async findAlunoByCpf(cpfDigits: string) {
    const a = this.estado.alunos.find((x) => normalizarCpf(x.cpf) === cpfDigits);
    return a ? copia(a) : null;
  }
  async getInscricao(id: string) {
    const i = this.estado.inscricoes.find((x) => x.id === id);
    return i ? copia(i) : null;
  }
  async getCertificado(id: string) {
    const c = this.estado.certificados.find((x) => x.id === id);
    return c ? copia(c) : null;
  }
  async listInscricoesByTurma(turmaId: string) {
    return this.estado.inscricoes.filter((i) => i.turmaId === turmaId).map(copia);
  }
  async listInscricoesByAluno(alunoId: string) {
    return this.estado.inscricoes.filter((i) => i.alunoId === alunoId).map(copia);
  }
  async listInscricoesByCpf(cpfDigits: string) {
    return this.estado.inscricoes.filter((i) => normalizarCpf(i.cpfSnapshot) === cpfDigits).map(copia);
  }

  putTurma(turma: Turma) {
    this.gravacoes.push({ tipo: "turma", valor: copia(turma) });
  }
  deleteTurma(id: string) {
    this.gravacoes.push({ tipo: "turma-excluir", id });
  }
  putAluno(aluno: Aluno) {
    this.gravacoes.push({ tipo: "aluno", valor: copia(aluno) });
  }
  putInscricao(inscricao: Inscricao) {
    this.gravacoes.push({ tipo: "inscricao", valor: copia(inscricao) });
  }
  putCertificado(certificado: Certificado) {
    this.gravacoes.push({ tipo: "certificado", valor: copia(certificado) });
  }
  putArquivo(arquivo: Arquivo) {
    this.gravacoes.push({ tipo: "arquivo", valor: copia(arquivo) });
  }

  aplicar() {
    for (const g of this.gravacoes) {
      switch (g.tipo) {
        case "turma":
          upsert(this.estado.turmas, g.valor);
          break;
        case "turma-excluir":
          this.estado.turmas = this.estado.turmas.filter((t) => t.id !== g.id);
          break;
        case "aluno":
          upsert(this.estado.alunos, g.valor);
          break;
        case "inscricao":
          upsert(this.estado.inscricoes, g.valor);
          break;
        case "certificado":
          upsert(this.estado.certificados, g.valor);
          break;
        case "arquivo":
          upsert(this.estado.arquivos, g.valor);
          break;
      }
    }
  }
}

/** Armazenamento em memória: desenvolvimento, testes e demonstração. */
export class MemoryRepo implements Repo {
  readonly tipo = "memoria" as const;
  private estado: EstadoMemoria;
  private fila: Promise<unknown> = Promise.resolve();
  private tentativas = new Map<string, { contagem: number; expiraEm: number }>();

  constructor(
    inicial: EstadoMemoria,
    private readonly fabricaDemonstracao?: () => EstadoMemoria,
  ) {
    this.estado = copia(inicial);
  }

  transaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
    const executar = async () => {
      const tx = new MemoryTx(this.estado);
      const resultado = await fn(tx);
      tx.aplicar();
      return resultado;
    };
    const proxima = this.fila.then(executar, executar);
    this.fila = proxima.catch(() => undefined);
    return proxima;
  }

  async listTurmas() {
    return this.estado.turmas.map(copia);
  }
  async getTurma(id: string) {
    const t = this.estado.turmas.find((x) => x.id === id);
    return t ? copia(t) : null;
  }
  async listInscricoes() {
    return this.estado.inscricoes.map(copia);
  }
  async listInscricoesByTurma(turmaId: string) {
    return this.estado.inscricoes.filter((i) => i.turmaId === turmaId).map(copia);
  }
  async listInscricoesByAluno(alunoId: string) {
    return this.estado.inscricoes.filter((i) => i.alunoId === alunoId).map(copia);
  }
  async listAlunos() {
    return this.estado.alunos.map(copia);
  }
  async getAluno(id: string) {
    const a = this.estado.alunos.find((x) => x.id === id);
    return a ? copia(a) : null;
  }
  async findAlunoByCpf(cpfDigits: string) {
    const a = this.estado.alunos.find((x) => normalizarCpf(x.cpf) === cpfDigits);
    return a ? copia(a) : null;
  }
  async listCertificados() {
    return this.estado.certificados.map(copia);
  }
  async listCertificadosByAluno(alunoId: string) {
    return this.estado.certificados.filter((c) => c.alunoId === alunoId).map(copia);
  }
  async getCertificado(id: string) {
    const c = this.estado.certificados.find((x) => x.id === id);
    return c ? copia(c) : null;
  }
  async getArquivo(id: string) {
    const a = this.estado.arquivos.find((x) => x.id === id);
    return a ? copia(a) : null;
  }

  async registrarTentativa(chave: string, limite: number, janelaMs: number) {
    const agora = Date.now();
    const atual = this.tentativas.get(chave);
    if (!atual || atual.expiraEm <= agora) {
      this.tentativas.set(chave, { contagem: 1, expiraEm: agora + janelaMs });
      return true;
    }
    atual.contagem += 1;
    return atual.contagem <= limite;
  }

  async resetarDemonstracao() {
    if (!this.fabricaDemonstracao) return;
    this.estado = this.fabricaDemonstracao();
    this.tentativas.clear();
  }
}
