import { describe, expect, it } from "vitest";
import { assinarTokenAluno, tokenDoCabecalho, verificarTokenAluno } from "@/lib/server/student-token";
import { SEGREDO } from "./apoio/dados";

const AGORA = Date.parse("2026-12-07T15:00:00Z");
const DIA = 24 * 60 * 60 * 1000;

describe("acesso do aluno sem senha", () => {
  it("o celular guarda um acesso que vale por 180 dias", () => {
    const token = assinarTokenAluno("aluno_123", SEGREDO, AGORA);
    expect(verificarTokenAluno(token, SEGREDO, AGORA)).toBe("aluno_123");
    expect(verificarTokenAluno(token, SEGREDO, AGORA + 179 * DIA)).toBe("aluno_123");
    expect(verificarTokenAluno(token, SEGREDO, AGORA + 181 * DIA)).toBeNull();
  });

  it("recusa acesso assinado com outro segredo", () => {
    const token = assinarTokenAluno("aluno_123", SEGREDO, AGORA);
    expect(verificarTokenAluno(token, "outro-segredo-com-mais-de-24-caracteres", AGORA)).toBeNull();
  });

  it("recusa acesso alterado para ver outro aluno", () => {
    const token = assinarTokenAluno("aluno_123", SEGREDO, AGORA);
    const [, assinatura] = token.split(".");
    const outro = Buffer.from(JSON.stringify({ a: "aluno_999", e: AGORA + DIA, v: 1 })).toString("base64url");
    expect(verificarTokenAluno(`${outro}.${assinatura}`, SEGREDO, AGORA)).toBeNull();
  });

  it("recusa texto que não é acesso", () => {
    for (const lixo of ["", "abc", "a.b", "a.b.c", ".", `${"x".repeat(10)}.`]) {
      expect(verificarTokenAluno(lixo, SEGREDO, AGORA)).toBeNull();
    }
  });

  it("lê o acesso do cabeçalho Authorization", () => {
    const req = (valor?: string) => new Request("http://teste/api", { headers: valor ? { authorization: valor } : {} });
    expect(tokenDoCabecalho(req("Bearer abc.def"))).toBe("abc.def");
    expect(tokenDoCabecalho(req("bearer   abc.def "))).toBe("abc.def");
    expect(tokenDoCabecalho(req("Basic abc"))).toBeNull();
    expect(tokenDoCabecalho(req())).toBeNull();
  });
});
