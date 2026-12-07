import { describe, expect, it } from "vitest";
import {
  completarCpf,
  cpfValido,
  formatarCpf,
  linkWhatsapp,
  mascaraData,
  mascaraTelefone,
  normalizarNome,
  normalizarTelefone,
  parseDataNascimento,
  urlSegura,
} from "@/lib/validation";
import { HOJE } from "./apoio/dados";

describe("CPF", () => {
  it("aceita CPF com os dígitos certos, com ou sem pontuação", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("52998224725")).toBe(true);
  });

  it("recusa dígito errado, números repetidos e tamanho errado", () => {
    expect(cpfValido("529.982.247-26")).toBe(false);
    expect(cpfValido("111.111.111-11")).toBe(false);
    expect(cpfValido("5299822472")).toBe(false);
    expect(cpfValido("")).toBe(false);
  });

  it("formata e completa os dígitos verificadores", () => {
    expect(formatarCpf("52998224725")).toBe("529.982.247-25");
    expect(completarCpf("529982247")).toBe("529.982.247-25");
    expect(cpfValido(completarCpf("390533447"))).toBe(true);
  });
});

describe("data de nascimento", () => {
  it("aceita dd/mm/aaaa e aaaa-mm-dd", () => {
    expect(parseDataNascimento("15/03/1972", HOJE)).toBe("1972-03-15");
    expect(parseDataNascimento("1972-03-15", HOJE)).toBe("1972-03-15");
  });

  it("recusa data que não existe ou fora do formato", () => {
    expect(parseDataNascimento("31/02/1990", HOJE)).toBeNull();
    expect(parseDataNascimento("1990", HOJE)).toBeNull();
    expect(parseDataNascimento("15-03-1972", HOJE)).toBeNull();
  });

  it("aceita de 14 a 110 anos, contando o aniversário", () => {
    expect(parseDataNascimento("07/12/2012", HOJE)).toBe("2012-12-07");
    expect(parseDataNascimento("08/12/2012", HOJE)).toBeNull();
    expect(parseDataNascimento("07/12/1916", HOJE)).toBe("1916-12-07");
    expect(parseDataNascimento("06/12/1915", HOJE)).toBeNull();
  });

  it("põe as barras enquanto a pessoa digita", () => {
    expect(mascaraData("15031972")).toBe("15/03/1972");
    expect(mascaraData("150")).toBe("15/0");
  });
});

describe("telefone", () => {
  it("formata celular e fixo com DDD, com ou sem +55", () => {
    expect(normalizarTelefone("12981112233")).toBe("(12) 98111-2233");
    expect(normalizarTelefone("+55 (12) 3922-0000")).toBe("(12) 3922-0000");
  });

  it("recusa número sem DDD e celular sem o 9", () => {
    expect(normalizarTelefone("98111-2233")).toBeNull();
    expect(normalizarTelefone("12881112233")).toBeNull();
    expect(normalizarTelefone("02981112233")).toBeNull();
  });

  it("põe parênteses e traço enquanto a pessoa digita", () => {
    expect(mascaraTelefone("1298111")).toBe("(12) 9811-1");
    expect(mascaraTelefone("12981112233")).toBe("(12) 98111-2233");
  });

  it("monta o link do WhatsApp com 55 e a mensagem", () => {
    expect(linkWhatsapp("(12) 98111-2233", "Olá")).toBe("https://wa.me/5512981112233?text=Ol%C3%A1");
  });
});

describe("nome e links", () => {
  it("pede nome e sobrenome, só com letras", () => {
    expect(normalizarNome("  maria   da silva ")).toBe("maria da silva");
    expect(normalizarNome("Maria")).toBeNull();
    expect(normalizarNome("Maria 123")).toBeNull();
    expect(normalizarNome("José D'Ávila")).toBe("José D'Ávila");
  });

  it("só aceita links http e https", () => {
    expect(urlSegura("https://chat.whatsapp.com/abc")).toBe("https://chat.whatsapp.com/abc");
    expect(urlSegura("javascript:alert(1)")).toBeNull();
    expect(urlSegura("não é link")).toBeNull();
  });
});
