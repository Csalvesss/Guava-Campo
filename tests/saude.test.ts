import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as saude } from "@/app/api/saude/route";
import { GET as turmas } from "@/app/api/turmas/route";

const contexto = { params: Promise.resolve({}) };

function producao(chave: string) {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("DEMO_MODE", "");
  vi.stubEnv("GUAVA_DEPLOY_CONTEXT", "production");
  vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", chave);
  vi.stubEnv("SESSION_SECRET", "segredo-de-producao-com-mais-de-24-caracteres");
  vi.stubEnv("ADMIN_EMAILS", "equipe@example.com");
}

beforeEach(() => {
  delete (globalThis as { __guavaSaude?: unknown }).__guavaSaude;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("verificação de funcionamento", () => {
  it("em demonstração, responde que está tudo certo", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const resposta = await saude();
    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toMatchObject({ ok: true, modo: "demonstracao" });
  });

  it("aponta chave do Firebase incompleta sem mostrar o valor", async () => {
    producao('{"project_id":"guava-campo"}');
    const resposta = await saude();
    expect(resposta.status).toBe(503);
    const corpo = await resposta.json();
    expect(corpo).toMatchObject({ ok: false, modo: "producao", credencial: "invalida", banco: "nao_verificado" });
    expect(JSON.stringify(corpo)).not.toContain("guava-campo");
  });

  it("aponta chave que não é JSON", async () => {
    producao("isto-nao-e-uma-chave");
    const corpo = await (await saude()).json();
    expect(corpo).toMatchObject({ credencial: "invalida", codigo: "json" });
  });

  it("descreve o formato da chave cortada sem mostrar nenhum trecho dela", async () => {
    const cortada = '{"project_id":"projeto-secreto","private_key":"-----BEGIN PRIVATE KEY-----\\nSEGREDO';
    producao(cortada);
    const corpo = await (await saude()).json();
    expect(corpo).toMatchObject({
      credencial: "invalida",
      codigo: "json",
      node: process.version,
      formato: { caracteres: cortada.length, comecaCom: "chave", terminaCom: "outro" },
    });
    expect(JSON.stringify(corpo)).not.toMatch(/projeto-secreto|SEGREDO|PRIVATE/);
  });
});

describe("site com a chave do Firebase errada", () => {
  it("a lista de turmas responde com erro tratado, sem derrubar o servidor", async () => {
    producao("{}");
    const resposta = await turmas(new Request("http://localhost/api/turmas"), contexto);
    expect(resposta.status).toBe(500);
    expect(await resposta.json()).toMatchObject({ ok: false, titulo: "Erro inesperado" });
  });
});
