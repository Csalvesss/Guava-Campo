/**
 * Planilhas CSV: gerar (para abrir no Excel em português) e ler (importar a
 * lista de alunos). Sem dependência de navegador, para poder testar.
 */

export type Celula = string | number | boolean | null | undefined;

/** Começo de célula que o Excel trataria como fórmula. */
const VIRA_FORMULA = /^[=+\-@\t\r]/;

export function celulaCsv(valor: Celula): string {
  let texto = valor === null || valor === undefined ? "" : typeof valor === "boolean" ? (valor ? "Sim" : "Não") : String(valor);
  // Só texto pode trazer fórmula escondida; número negativo continua número.
  if (typeof valor === "string" && VIRA_FORMULA.test(texto)) texto = `'${texto}`;
  return `"${texto.replace(/"/g, '""')}"`;
}

/** CSV com ponto e vírgula e BOM: o Excel em português abre com acentos e colunas certas. */
export function gerarCsv(linhas: Celula[][]): string {
  return `﻿${linhas.map((linha) => linha.map(celulaCsv).join(";")).join("\r\n")}\r\n`;
}

function separadorDaLinha(linha: string): string {
  const conta = (c: string) => linha.split(c).length - 1;
  return [",", "\t"].reduce((melhor, c) => (conta(c) > conta(melhor) ? c : melhor), ";");
}

/** Lê CSV com ; , ou tab, aspas e quebras de linha dentro de aspas. Ignora linhas vazias. */
export function lerCsv(texto: string): string[][] {
  const fonte = texto.replace(/^﻿/, "");
  const separador = separadorDaLinha(fonte.split(/\r?\n/, 1)[0] ?? "");
  const linhas: string[][] = [];
  let linha: string[] = [];
  let celula = "";
  let dentroDeAspas = false;

  for (let i = 0; i < fonte.length; i++) {
    const c = fonte[i];
    if (dentroDeAspas) {
      if (c === '"' && fonte[i + 1] === '"') {
        celula += '"';
        i++;
      } else if (c === '"') {
        dentroDeAspas = false;
      } else {
        celula += c;
      }
    } else if (c === '"' && celula.trim() === "") {
      dentroDeAspas = true;
      celula = "";
    } else if (c === separador) {
      linha.push(celula.trim());
      celula = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && fonte[i + 1] === "\n") i++;
      linha.push(celula.trim());
      linhas.push(linha);
      linha = [];
      celula = "";
    } else {
      celula += c;
    }
  }
  if (celula.trim() !== "" || linha.length > 0) {
    linha.push(celula.trim());
    linhas.push(linha);
  }
  return linhas.filter((l) => l.some((c) => c !== ""));
}

/* ---------------- Importação de alunos ---------------- */

export type CampoImportacao =
  | "nome"
  | "cpf"
  | "dataNascimento"
  | "telefone"
  | "categoria"
  | "municipio"
  | "propriedade"
  | "atividadePrincipal"
  | "associado";

export const rotulosImportacao: Record<CampoImportacao, string> = {
  nome: "Nome",
  cpf: "CPF",
  dataNascimento: "Nascimento",
  telefone: "Telefone",
  categoria: "Categoria",
  municipio: "Cidade",
  propriedade: "Propriedade",
  atividadePrincipal: "Atividade",
  associado: "Associado",
};

/** Nomes de coluna aceitos (sem acento, minúsculos). */
const SINONIMOS: Record<CampoImportacao, string[]> = {
  nome: ["nome", "nome completo", "participante", "nome do participante", "aluno", "nome do aluno"],
  cpf: ["cpf", "cpf do participante", "documento"],
  dataNascimento: ["nascimento", "data de nascimento", "data nascimento", "dt nascimento", "data de nasc", "dt nasc"],
  telefone: ["telefone", "celular", "whatsapp", "fone", "telefone celular", "contato", "tel"],
  categoria: ["categoria", "tipo", "tipo de participante", "perfil", "publico"],
  municipio: ["municipio", "cidade", "municipio de residencia", "cidade onde mora"],
  propriedade: ["propriedade", "nome da propriedade", "sitio", "fazenda"],
  atividadePrincipal: ["atividade", "atividade principal", "producao", "o que produz"],
  associado: ["associado", "socio", "e associado"],
};

function normalizarCabecalho(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Qual coluna da planilha corresponde a cada campo. */
export function mapearColunas(cabecalho: string[]): Partial<Record<CampoImportacao, number>> {
  const mapa: Partial<Record<CampoImportacao, number>> = {};
  const normalizados = cabecalho.map(normalizarCabecalho);
  for (const campo of Object.keys(SINONIMOS) as CampoImportacao[]) {
    const indice = normalizados.findIndex((h) => SINONIMOS[campo].includes(h));
    if (indice !== -1 && !Object.values(mapa).includes(indice)) mapa[campo] = indice;
  }
  return mapa;
}

/** Começos de palavra que indicam cada categoria do SICP. */
const PALAVRAS_DA_CATEGORIA: [string, string][] = [
  ["produt", "produtor"],
  ["agricult", "produtor"],
  ["pecuarist", "produtor"],
  ["trabalh", "trabalhador"],
  ["empregad", "trabalhador"],
  ["famil", "familiar"],
  ["dependente", "familiar"],
  ["filh", "familiar"],
  ["espos", "familiar"],
  ["conjuge", "familiar"],
];

/**
 * "Produtor rural" -> produtor; "Familiar do produtor" -> familiar;
 * "Agricultor familiar" -> produtor. Vale a palavra que aparece primeiro.
 * O servidor recusa o que não reconhecer.
 */
export function categoriaDaPlanilha(texto: string): string {
  const t = normalizarCabecalho(texto);
  let achada: { posicao: number; categoria: string } | null = null;
  for (const [palavra, categoria] of PALAVRAS_DA_CATEGORIA) {
    const posicao = t.indexOf(palavra);
    if (posicao !== -1 && (achada === null || posicao < achada.posicao)) achada = { posicao, categoria };
  }
  return achada?.categoria ?? t;
}

function simOuNao(texto: string): boolean {
  return ["sim", "s", "x", "1", "true", "verdadeiro"].includes(normalizarCabecalho(texto));
}

export interface PlanilhaDeAlunos {
  colunas: Partial<Record<CampoImportacao, number>>;
  faltando: CampoImportacao[];
  linhas: Record<string, string | boolean>[];
  semCidade: boolean;
}

const OBRIGATORIOS: CampoImportacao[] = ["nome", "cpf", "telefone", "categoria"];

/** Transforma o CSV na lista que a API de importação recebe. */
export function prepararImportacao(tabela: string[][], cidadePadrao: string): PlanilhaDeAlunos {
  const [cabecalho = [], ...corpo] = tabela;
  const colunas = mapearColunas(cabecalho);
  const faltando = OBRIGATORIOS.filter((c) => colunas[c] === undefined);
  const semCidade = colunas.municipio === undefined;
  const valor = (linha: string[], campo: CampoImportacao) => {
    const i = colunas[campo];
    return i === undefined ? "" : (linha[i] ?? "").trim();
  };

  const linhas = corpo.map((linha) => {
    const item: Record<string, string | boolean> = {
      nome: valor(linha, "nome"),
      cpf: valor(linha, "cpf"),
      dataNascimento: valor(linha, "dataNascimento"),
      telefone: valor(linha, "telefone"),
      categoria: categoriaDaPlanilha(valor(linha, "categoria")),
      municipio: valor(linha, "municipio") || cidadePadrao,
    };
    if (colunas.propriedade !== undefined) item.propriedade = valor(linha, "propriedade");
    if (colunas.atividadePrincipal !== undefined) item.atividadePrincipal = valor(linha, "atividadePrincipal");
    if (colunas.associado !== undefined) item.associado = simOuNao(valor(linha, "associado"));
    return item;
  });

  return { colunas, faltando, linhas, semCidade };
}

/** Modelo da planilha para a equipe preencher. */
export function modeloDeImportacao(): string {
  return gerarCsv([
    ["Nome", "CPF", "Nascimento", "Telefone", "Categoria", "Cidade", "Propriedade", "Atividade", "Associado"],
    ["Maria Exemplo da Silva", "000.000.000-00", "15/03/1972", "(12) 98111-2233", "Produtor", "São José dos Campos", "Sítio Exemplo", "Hortaliças", "Sim"],
  ]);
}
