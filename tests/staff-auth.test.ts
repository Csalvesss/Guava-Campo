import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type CryptoKey } from "jose";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as sessao } from "@/app/api/admin/sessao/route";
import { projetoDoFirebase } from "@/lib/server/firestore-repo";
import { autenticarEquipe, usarChavesDeTeste } from "@/lib/server/staff-auth";

const PROJETO = "guava-campo-teste";
let chaveDoGoogle: CryptoKey;
let chaveDeOutroEmissor: CryptoKey;

beforeAll(async () => {
  const google = await generateKeyPair("RS256");
  const outro = await generateKeyPair("RS256");
  chaveDoGoogle = google.privateKey;
  chaveDeOutroEmissor = outro.privateKey;
  const publica = { ...(await exportJWK(google.publicKey)), kid: "chave-1", alg: "RS256" };
  usarChavesDeTeste(createLocalJWKSet({ keys: [publica] }));
});

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("DEMO_MODE", "");
  vi.stubEnv("GUAVA_DEPLOY_CONTEXT", "production");
  vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", "{}");
  vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", PROJETO);
  vi.stubEnv("ADMIN_EMAILS", "equipe@example.com");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

type Ajustes = {
  email?: string;
  verificado?: boolean;
  publico?: string;
  emissor?: string;
  expiraEm?: number;
  outraChave?: boolean;
  semUsuario?: boolean;
};

async function tokenDoLogin(ajustes: Ajustes = {}) {
  const agora = Math.floor(Date.now() / 1000);
  const jwt = new SignJWT({
    email: ajustes.email ?? "Equipe@Example.com",
    email_verified: ajustes.verificado ?? true,
    auth_time: agora - 60,
  })
    .setProtectedHeader({ alg: "RS256", kid: "chave-1" })
    .setIssuer(ajustes.emissor ?? `https://securetoken.google.com/${PROJETO}`)
    .setAudience(ajustes.publico ?? PROJETO)
    .setIssuedAt(agora - 60)
    .setExpirationTime(ajustes.expiraEm ?? agora + 3600);
  if (!ajustes.semUsuario) jwt.setSubject("uid-da-equipe");
  return jwt.sign(ajustes.outraChave ? chaveDeOutroEmissor : chaveDoGoogle);
}

function pedido(token?: string) {
  const headers = token ? { authorization: `Bearer ${token}` } : undefined;
  return new Request("http://localhost/api/admin/sessao", { headers });
}

describe("login da equipe no painel", () => {
  it("aceita o login Google de um e-mail da equipe", async () => {
    const resultado = await autenticarEquipe(pedido(await tokenDoLogin()));
    expect(resultado).toEqual({ ok: true, equipe: { email: "equipe@example.com", demonstracao: false } });

    const resposta = await sessao(pedido(await tokenDoLogin()));
    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toMatchObject({ autorizado: true, email: "equipe@example.com" });
  });

  it("recusa quem não está na lista da equipe", async () => {
    const resposta = await sessao(pedido(await tokenDoLogin({ email: "outra@example.com" })));
    expect(resposta.status).toBe(403);
    expect(await resposta.json()).toMatchObject({ autorizado: false });
  });

  it("recusa e-mail não verificado", async () => {
    const resultado = await autenticarEquipe(pedido(await tokenDoLogin({ verificado: false })));
    expect(resultado.ok).toBe(false);
    if (!resultado.ok) expect(resultado.resposta.status).toBe(403);
  });

  it.each<[string, Ajustes]>([
    ["de outro projeto", { publico: "outro-projeto" }],
    ["de outro emissor", { emissor: "https://securetoken.google.com/outro-projeto" }],
    ["vencido", { expiraEm: Math.floor(Date.now() / 1000) - 120 }],
    ["assinado com outra chave", { outraChave: true }],
    ["sem usuário", { semUsuario: true }],
  ])("recusa token %s", async (_caso, ajustes) => {
    const resposta = await sessao(pedido(await tokenDoLogin(ajustes)));
    expect(resposta.status).toBe(401);
    expect(await resposta.json()).toMatchObject({ autorizado: false, mensagem: "Sua sessão expirou. Entre novamente." });
  });

  it("pede o login quando não há token", async () => {
    const resposta = await sessao(pedido());
    expect(resposta.status).toBe(401);
    expect(await resposta.json()).toMatchObject({ mensagem: "Entre com a conta Google da equipe." });
  });

  it("usa o projeto da chave do Firebase quando a configuração pública falta", async () => {
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "");
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", chaveDeServico());
    const resultado = await autenticarEquipe(pedido(await tokenDoLogin()));
    expect(resultado.ok).toBe(true);
  });

  it("avisa quando o projeto do Firebase não foi configurado", async () => {
    vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", "");
    const resposta = await sessao(pedido(await tokenDoLogin()));
    expect(resposta.status).toBe(503);
  });
});

/** Conta de serviço fictícia: só o formato importa aqui. */
function chaveDeServico(chavePrivada = "-----BEGIN PRIVATE KEY-----\\nABC\\nDEF\\n-----END PRIVATE KEY-----\\n") {
  return `{
  "type": "service_account",
  "project_id": "${PROJETO}",
  "client_email": "conta@${PROJETO}.iam.gserviceaccount.com",
  "private_key": "${chavePrivada}"
}`;
}

describe("leitura da chave do Firebase colada no Netlify", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_FIREBASE_PROJECT_ID", ""));

  it.each([
    ["como veio do Firebase", chaveDeServico()],
    ["entre aspas simples", `'${chaveDeServico()}'`],
    ["entre aspas duplas", `"${chaveDeServico()}"`],
    ["como texto JSON escapado", JSON.stringify(chaveDeServico())],
    ["com quebras de linha reais na chave privada", chaveDeServico("-----BEGIN PRIVATE KEY-----\nABC\r\nDEF\n-----END PRIVATE KEY-----\n")],
    ["em base64", Buffer.from(chaveDeServico()).toString("base64")],
  ])("aceita a chave %s", (_caso, valor) => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", `\n  ${valor}  \n`);
    expect(projetoDoFirebase()).toBe(PROJETO);
  });

  it("não aceita chave cortada", () => {
    vi.stubEnv("FIREBASE_SERVICE_ACCOUNT", chaveDeServico().slice(0, 80));
    expect(projetoDoFirebase()).toBeNull();
  });
});
