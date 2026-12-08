import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as dadosDoPainel } from "@/app/api/admin/dados/route";
import { GET as consultaComAcesso, POST as consulta } from "@/app/api/consulta/route";
import { POST as inscrever } from "@/app/api/inscricoes/route";
import { GET as turmas } from "@/app/api/turmas/route";
import { ALUNO_DEMO, criarEstadoDemonstracao } from "@/lib/server/demo-seed";
import { usarRepoDeTeste } from "@/lib/server/get-repo";
import { MemoryRepo } from "@/lib/server/memory-repo";
import { completarCpf } from "@/lib/validation";
import { pessoa } from "./apoio/dados";

const contexto = { params: Promise.resolve({}) };

function pedido(caminho: string, opcoes: { corpo?: unknown; texto?: string; token?: string; ip?: string } = {}) {
  const headers: Record<string, string> = { "x-nf-client-connection-ip": opcoes.ip ?? "203.0.113.10" };
  if (opcoes.token) headers.authorization = `Bearer ${opcoes.token}`;
  const body = opcoes.texto ?? (opcoes.corpo === undefined ? undefined : JSON.stringify(opcoes.corpo));
  if (body !== undefined) headers["content-type"] = "application/json";
  return new Request(`http://localhost${caminho}`, { method: body === undefined ? "GET" : "POST", headers, body });
}

/** Ambiente: demonstração (padrão), produção com Firebase ou produção sem configurar. */
function ambiente(modo: "demonstracao" | "producao" | "desligado") {
  vi.stubEnv("NODE_ENV", modo === "demonstracao" ? "development" : "production");
  vi.stubEnv("DEMO_MODE", "");
  vi.stubEnv("GUAVA_DEPLOY_CONTEXT", "production");
  vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", modo === "producao" ? "{}" : "");
  vi.stubEnv("SESSION_SECRET", modo === "producao" ? "segredo-de-producao-com-mais-de-24-caracteres" : "");
  vi.stubEnv("ADMIN_EMAILS", "equipe@example.com");
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", modo === "producao" ? "guava-campo-teste" : "");
}

beforeEach(() => {
  ambiente("demonstracao");
  usarRepoDeTeste(new MemoryRepo(criarEstadoDemonstracao()));
});

afterEach(() => {
  usarRepoDeTeste(undefined);
  vi.unstubAllEnvs();
});

describe("site público", () => {
  it("lista as turmas abertas", async () => {
    const resposta = await turmas(pedido("/api/turmas"), contexto);
    expect(resposta.status).toBe(200);
    const corpo = await resposta.json();
    expect(corpo.ok).toBe(true);
    expect(corpo.turmas.map((t: { id: string }) => t.id)).toContain("demo-horta");
  });

  it("inscreve sem login, recusa a repetição e aponta os campos errados", async () => {
    const dados = { ...pessoa("111444777"), turmaId: "demo-horta" };
    const criada = await inscrever(pedido("/api/inscricoes", { corpo: dados }), contexto);
    expect(criada.status).toBe(201);
    expect(await criada.json()).toMatchObject({ ok: true, status: "pendente" });

    const repetida = await inscrever(pedido("/api/inscricoes", { corpo: dados }), contexto);
    expect(repetida.status).toBe(409);
    expect(await repetida.json()).toMatchObject({ ok: false, titulo: "Inscrição não permitida" });

    const errada = await inscrever(pedido("/api/inscricoes", { corpo: { ...dados, cpf: "123" } }), contexto);
    expect(errada.status).toBe(400);
    expect((await errada.json()).erros).toEqual([{ campo: "cpf", mensagem: "CPF inválido. Verifique os 11 dígitos." }]);
  });

  it("recusa envio que não é JSON ou que é grande demais", async () => {
    const quebrado = await inscrever(pedido("/api/inscricoes", { texto: "{nome:" }), contexto);
    expect(quebrado.status).toBe(400);
    const grande = await inscrever(pedido("/api/inscricoes", { corpo: { nome: "x".repeat(70 * 1024) } }), contexto);
    expect(grande.status).toBe(413);
  });

  it("consulta com CPF e nascimento e depois só com o acesso guardado no celular", async () => {
    const resposta = await consulta(pedido("/api/consulta", { corpo: ALUNO_DEMO }), contexto);
    expect(resposta.status).toBe(200);
    const { token } = await resposta.json();

    const comAcesso = await consultaComAcesso(pedido("/api/consulta", { token }), contexto);
    expect(comAcesso.status).toBe(200);
    expect((await comAcesso.json()).aluno.primeiroNome).toBe("Maria");

    expect((await consultaComAcesso(pedido("/api/consulta"), contexto)).status).toBe(401);
    expect((await consultaComAcesso(pedido("/api/consulta", { token: `${token}x` }), contexto)).status).toBe(401);
  });

  it("barra quem fica tentando datas de nascimento (por aparelho e por CPF)", async () => {
    // Mesmo aparelho, CPFs diferentes: a 11ª tentativa em 10 minutos é barrada.
    for (let n = 1; n <= 10; n++) {
      const r = await consulta(pedido("/api/consulta", { corpo: { cpf: completarCpf(String(300000000 + n)), dataNascimento: "01/01/1980" } }), contexto);
      expect(r.status).toBe(404);
    }
    const barrada = await consulta(pedido("/api/consulta", { corpo: ALUNO_DEMO }), contexto);
    expect(barrada.status).toBe(429);
    expect(barrada.headers.get("retry-after")).toBe("600");

    // Mesmo CPF, aparelhos diferentes: também é barrado.
    for (let n = 1; n <= 10; n++) {
      const r = await consulta(pedido("/api/consulta", { corpo: { cpf: ALUNO_DEMO.cpf, dataNascimento: `${String(n).padStart(2, "0")}/01/1980` }, ip: `198.51.100.${n}` }), contexto);
      expect(r.status).toBe(404);
    }
    const porCpf = await consulta(pedido("/api/consulta", { corpo: ALUNO_DEMO, ip: "198.51.100.99" }), contexto);
    expect(porCpf.status).toBe(429);
  });
});

describe("painel do sindicato", () => {
  it("na demonstração abre sem login, com dados de exemplo", async () => {
    const resposta = await dadosDoPainel(pedido("/api/admin/dados"), contexto);
    expect(resposta.status).toBe(200);
    const corpo = await resposta.json();
    expect(corpo.modo).toBe("demonstracao");
    expect(corpo.turmas).toHaveLength(6);
  });

  it("em produção pede o login Google da equipe", async () => {
    ambiente("producao");
    const semLogin = await dadosDoPainel(pedido("/api/admin/dados"), contexto);
    expect(semLogin.status).toBe(401);
    expect(await semLogin.json()).toMatchObject({ titulo: "Entre com sua conta" });

    const tokenFalso = await dadosDoPainel(pedido("/api/admin/dados", { token: "nao-e-um-token" }), contexto);
    expect(tokenFalso.status).toBe(401);
  });

  it("produção sem configurar não recebe inscrição nem abre o painel", async () => {
    ambiente("desligado");
    const inscricao = await inscrever(pedido("/api/inscricoes", { corpo: { ...pessoa("111444777"), turmaId: "demo-horta" } }), contexto);
    expect(inscricao.status).toBe(503);
    expect((await dadosDoPainel(pedido("/api/admin/dados"), contexto)).status).toBe(503);
  });
});
