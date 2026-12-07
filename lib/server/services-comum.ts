import "server-only";
import { createHash, randomInt, randomUUID } from "node:crypto";
import type { ErroCampo, TurmaPublica } from "@/lib/api-types";
import { encontrosOrdenados, turmaAceitaInscricao, vagasRestantes } from "@/lib/business-rules";
import type { CategoriaAluno, Inscricao, Turma } from "@/lib/types";
import {
  cpfValido,
  formatarCpf,
  normalizarNome,
  normalizarTelefone,
  normalizarTextoCurto,
  parseDataNascimento,
  somenteDigitos,
} from "@/lib/validation";

export const CATEGORIAS: CategoriaAluno[] = ["produtor", "trabalhador", "familiar"];

export function novoId(prefixo: string): string {
  return `${prefixo}_${randomUUID().replace(/-/g, "").slice(0, 20)}`;
}

/** Id fixo por CPF: evita aluno duplicado mesmo com dois envios ao mesmo tempo. */
export function idDoAluno(cpfDigits: string): string {
  return `aluno_${createHash("sha256").update(`cpf:${cpfDigits}`).digest("hex").slice(0, 24)}`;
}

export function codigoCertificado(cursoNome: string, ano: string): string {
  const sigla =
    cursoNome
      .normalize("NFD")
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase() || "SNR";
  return `SJC-${ano}-${sigla}-${randomInt(1000, 10000)}`;
}

export function paraTurmaPublica(turma: Turma, inscricoesDaTurma: Inscricao[], hoje: Date): TurmaPublica {
  return {
    id: turma.id,
    cursoNome: turma.cursoNome,
    tipoCurso: turma.tipoCurso,
    eixo: turma.eixo,
    descricao: turma.descricao,
    cargaHoraria: turma.cargaHoraria,
    local: turma.local,
    endereco: turma.endereco,
    mapsUrl: turma.mapsUrl,
    municipio: turma.municipio,
    encontros: encontrosOrdenados(turma.encontros),
    capacidade: turma.capacidade,
    vagasRestantes: vagasRestantes(turma, inscricoesDaTurma),
    status: turma.status,
    aceitaInscricao: turmaAceitaInscricao(turma, hoje),
  };
}

export interface DadosAluno {
  nome: string;
  cpf: string;
  cpfDigits: string;
  dataNascimento: string;
  telefone: string;
  categoria: CategoriaAluno;
  municipio: string;
  propriedade: string | null;
  atividadePrincipal: string | null;
  associado: boolean;
}

const texto = (valor: unknown) => (typeof valor === "string" ? valor : "");

/** Valida os dados pessoais. Mensagens simples, uma por campo. */
export function validarDadosAluno(
  entrada: Record<string, unknown>,
  opcoes: { nascimentoObrigatorio: boolean; hoje: Date },
): { dados: DadosAluno; erros: [] } | { dados: null; erros: ErroCampo[] } {
  const erros: ErroCampo[] = [];

  const nome = normalizarNome(texto(entrada.nome));
  if (!nome) erros.push({ campo: "nome", mensagem: "Informe o nome completo, conforme o documento de identidade." });

  const cpfTexto = texto(entrada.cpf);
  if (!cpfValido(cpfTexto)) erros.push({ campo: "cpf", mensagem: "CPF inválido. Verifique os 11 dígitos." });

  let dataNascimento = "";
  const nascimentoTexto = texto(entrada.dataNascimento).trim();
  if (nascimentoTexto || opcoes.nascimentoObrigatorio) {
    const data = parseDataNascimento(nascimentoTexto, opcoes.hoje);
    if (!data) {
      erros.push({ campo: "dataNascimento", mensagem: "Data de nascimento inválida. Use o formato dd/mm/aaaa, por exemplo 15/03/1972." });
    } else {
      dataNascimento = data;
    }
  }

  const telefone = normalizarTelefone(texto(entrada.telefone));
  if (!telefone) erros.push({ campo: "telefone", mensagem: "Telefone inválido. Informe o DDD e o número, por exemplo (12) 98111-2233." });

  const categoria = texto(entrada.categoria) as CategoriaAluno;
  if (!CATEGORIAS.includes(categoria)) erros.push({ campo: "categoria", mensagem: "Selecione uma das opções." });

  const municipio = normalizarTextoCurto(entrada.municipio, 80);
  if (!municipio) erros.push({ campo: "municipio", mensagem: "Informe o município de residência." });

  if (erros.length > 0 || !nome || !telefone || !municipio) return { dados: null, erros };

  return {
    dados: {
      nome,
      cpf: formatarCpf(cpfTexto),
      cpfDigits: somenteDigitos(cpfTexto),
      dataNascimento,
      telefone,
      categoria,
      municipio,
      propriedade: normalizarTextoCurto(entrada.propriedade, 120),
      atividadePrincipal: normalizarTextoCurto(entrada.atividadePrincipal, 120),
      associado: entrada.associado === true,
    },
    erros: [],
  };
}
