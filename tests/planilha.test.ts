import { describe, expect, it } from "vitest";
import { categoriaDaPlanilha, celulaCsv, gerarCsv, lerCsv, modeloDeImportacao, prepararImportacao } from "@/lib/planilha";

const BOM = "﻿";

describe("gerar planilha para o Excel", () => {
  it("usa BOM, ponto e vírgula, aspas e quebra de linha do Windows", () => {
    const csv = gerarCsv([
      ["Nome", "Obs"],
      ["Maria", 'Disse "oi"'],
      [true, false],
      [null, 3],
    ]);
    expect(csv).toBe(`${BOM}"Nome";"Obs"\r\n"Maria";"Disse ""oi"""\r\n"Sim";"Não"\r\n"";"3"\r\n`);
  });

  it("neutraliza texto que o Excel trataria como fórmula", () => {
    expect(celulaCsv("=1+1")).toBe(`"'=1+1"`);
    expect(celulaCsv("+5512999")).toBe(`"'+5512999"`);
    expect(celulaCsv("@SOMA(A1)")).toBe(`"'@SOMA(A1)"`);
    expect(celulaCsv("-2+3")).toBe(`"'-2+3"`);
    expect(celulaCsv(-5)).toBe(`"-5"`);
  });
});

describe("ler planilha", () => {
  it("lê ponto e vírgula com BOM e ignora linhas vazias", () => {
    expect(lerCsv(`${BOM}Nome;CPF\r\nMaria;123\r\n\r\n;\r\n`)).toEqual([
      ["Nome", "CPF"],
      ["Maria", "123"],
    ]);
  });

  it("descobre se o separador é vírgula ou tab", () => {
    expect(lerCsv("Nome,CPF\nMaria,123")).toEqual([["Nome", "CPF"], ["Maria", "123"]]);
    expect(lerCsv("Nome\tCPF\nMaria\t123\n")).toEqual([["Nome", "CPF"], ["Maria", "123"]]);
  });

  it("respeita aspas: separador, quebra de linha e aspas dentro da célula", () => {
    const texto = 'Nome;Obs\n"Silva; Maria";"linha 1\nlinha 2"\n"""Zé"" da Silva";ok';
    expect(lerCsv(texto)).toEqual([
      ["Nome", "Obs"],
      ["Silva; Maria", "linha 1\nlinha 2"],
      ['"Zé" da Silva', "ok"],
    ]);
  });

  it("lê de volta o que gerou", () => {
    const linhas = [
      ["Nome", "Cidade", "Obs"],
      ["Ana Lúcia", "São José dos Campos", 'Disse "oi"; tchau'],
      ["José", "Jacareí", "linha\nnova"],
    ];
    expect(lerCsv(gerarCsv(linhas))).toEqual(linhas);
  });
});

describe("importar lista de alunos", () => {
  it("reconhece nomes de coluna comuns e a categoria escrita do jeito da equipe", () => {
    const tabela = [
      ["Nome Completo", "CPF", "Data de Nascimento", "Celular", "Tipo", "Município", "Sócio"],
      ["Maria da Silva", "529.982.247-25", "15/03/1972", "(12) 98111-2233", "Produtora rural", "Jacareí", "sim"],
      ["José Souza", "123", "", "12 98111 0000", "Empregado", "", "não"],
    ];
    const r = prepararImportacao(tabela, "São José dos Campos");
    expect(r.faltando).toEqual([]);
    expect(r.semCidade).toBe(false);
    expect(r.linhas).toEqual([
      {
        nome: "Maria da Silva",
        cpf: "529.982.247-25",
        dataNascimento: "15/03/1972",
        telefone: "(12) 98111-2233",
        categoria: "produtor",
        municipio: "Jacareí",
        associado: true,
      },
      {
        nome: "José Souza",
        cpf: "123",
        dataNascimento: "",
        telefone: "12 98111 0000",
        categoria: "trabalhador",
        municipio: "São José dos Campos",
        associado: false,
      },
    ]);
  });

  it("avisa as colunas obrigatórias que faltam e usa a cidade padrão", () => {
    const r = prepararImportacao([["Nome", "Observação"], ["Maria da Silva", "x"]], "São José dos Campos");
    expect(r.faltando).toEqual(["cpf", "telefone", "categoria"]);
    expect(r.semCidade).toBe(true);
    expect(r.linhas[0].municipio).toBe("São José dos Campos");
  });

  it("entende a categoria pela palavra que aparece primeiro", () => {
    expect(categoriaDaPlanilha("Produtor rural")).toBe("produtor");
    expect(categoriaDaPlanilha("Agricultor familiar")).toBe("produtor");
    expect(categoriaDaPlanilha("Familiar do produtor")).toBe("familiar");
    expect(categoriaDaPlanilha("Esposa do trabalhador")).toBe("familiar");
    expect(categoriaDaPlanilha("Trabalhador Rural")).toBe("trabalhador");
    expect(categoriaDaPlanilha("Outro")).toBe("outro");
  });

  it("o modelo para preencher tem as colunas que a importação reconhece", () => {
    const tabela = lerCsv(modeloDeImportacao());
    const r = prepararImportacao(tabela, "São José dos Campos");
    expect(r.faltando).toEqual([]);
    expect(Object.keys(r.colunas)).toHaveLength(9);
  });
});
