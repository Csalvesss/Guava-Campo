import { afterEach, describe, expect, it, vi } from "vitest";
import { modoDoSistema, segredoDeSessao } from "@/lib/server/config";

function ambiente({ contexto, chave, node = "production", demo = "" }: { contexto: string; chave: boolean; node?: string; demo?: string }) {
  vi.stubEnv("NODE_ENV", node);
  vi.stubEnv("DEMO_MODE", demo);
  vi.stubEnv("GUAVA_DEPLOY_CONTEXT", contexto);
  vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", chave ? "{}" : "");
  vi.stubEnv("SESSION_SECRET", "");
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("modo do sistema", () => {
  it("usa o banco real no site publicado com a chave do Firebase", () => {
    ambiente({ contexto: "production", chave: true });
    expect(modoDoSistema()).toBe("producao");
  });

  it("fica desligado no site publicado sem a chave", () => {
    ambiente({ contexto: "production", chave: false });
    expect(modoDoSistema()).toBe("desligado");
  });

  it.each(["deploy-preview", "branch-deploy", "dev"])("prévia (%s) fica em demonstração mesmo com a chave", (contexto) => {
    ambiente({ contexto, chave: true });
    expect(modoDoSistema()).toBe("demonstracao");
  });

  it("no computador, sem a chave, roda em demonstração", () => {
    ambiente({ contexto: "", chave: false, node: "development" });
    expect(modoDoSistema()).toBe("demonstracao");
  });

  it("sem SESSION_SECRET, produção não assina acesso de aluno", () => {
    ambiente({ contexto: "production", chave: true });
    expect(segredoDeSessao()).toBeNull();
  });
});
