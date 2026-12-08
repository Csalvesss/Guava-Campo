import { describe, expect, it } from "vitest";
import { appIdDoFirebase, valorColado } from "@/lib/valor-colado";

describe("valores do Firebase colados no Netlify", () => {
  it.each([
    ["AIzaChaveDeExemplo", "AIzaChaveDeExemplo"],
    ['AIzaChaveDeExemplo"', "AIzaChaveDeExemplo"],
    ['"AIzaChaveDeExemplo",', "AIzaChaveDeExemplo"],
    ["  'guava-campo.firebaseapp.com' , ", "guava-campo.firebaseapp.com"],
    ['""', undefined],
    ["", undefined],
    [undefined, undefined],
  ])("limpa %j", (colado, esperado) => {
    expect(valorColado(colado)).toBe(esperado);
  });

  it("aceita só appId no formato do Firebase", () => {
    expect(appIdDoFirebase('"1:642543830175:web:abc123def",')).toBe("1:642543830175:web:abc123def");
    expect(appIdDoFirebase("appId")).toBeUndefined();
    expect(appIdDoFirebase(undefined)).toBeUndefined();
  });
});
