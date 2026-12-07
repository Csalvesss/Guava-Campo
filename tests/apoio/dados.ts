import { criarEstadoDemonstracao } from "@/lib/server/demo-seed";
import type { EstadoMemoria } from "@/lib/server/memory-repo";
import type { Inscricao, Turma } from "@/lib/types";
import { completarCpf } from "@/lib/validation";

/** Segunda-feira, 7 de dezembro de 2026, meio-dia em Brasília. */
export const HOJE = new Date("2026-12-07T15:00:00Z");

export const SEGREDO = "segredo-de-teste-com-mais-de-24-caracteres";

/** Dados fictícios da demonstração, com as datas calculadas a partir de HOJE. */
export function estadoDeTeste(agora: Date = HOJE): EstadoMemoria {
  return criarEstadoDemonstracao(agora);
}

export function turmaDe(estado: EstadoMemoria, id: string): Turma {
  const turma = estado.turmas.find((t) => t.id === id);
  if (!turma) throw new Error(`turma ${id} não está nos dados de exemplo`);
  return turma;
}

export function inscricaoDe(estado: EstadoMemoria, turmaId: string, nome: string): Inscricao {
  const insc = estado.inscricoes.find((i) => i.turmaId === turmaId && i.alunoNome === nome);
  if (!insc) throw new Error(`${nome} não está inscrito em ${turmaId}`);
  return insc;
}

/** Pessoa fictícia para inscrever (CPF válido gerado a partir de 9 dígitos). */
export function pessoa(base9: string, extra: Record<string, unknown> = {}) {
  return {
    nome: "Pessoa de Teste da Silva",
    cpf: completarCpf(base9),
    dataNascimento: "10/05/1980",
    telefone: "(12) 99999-0000",
    categoria: "produtor",
    municipio: "São José dos Campos",
    aceitePrivacidade: true,
    ...extra,
  };
}

/** Arquivo em base64 que começa como um PDF de verdade. */
export const PDF_BASE64 = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n").toString("base64");
