import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  turbopack: {
    root: process.cwd(),
  },
  env: {
    // O Netlify informa no build se é produção, prévia ou branch.
    // Prévias usam dados de demonstração; produção sem Firebase fica desligada.
    GUAVA_DEPLOY_CONTEXT: process.env.CONTEXT ?? "",
  },
  async redirects() {
    // Endereços da versão antiga (com login de aluno).
    return [
      {
        source: "/entrar",
        has: [{ type: "query", key: "perfil", value: "sindicato" }],
        destination: "/sindicato",
        permanent: true,
      },
      { source: "/entrar", destination: "/minhas-inscricoes", permanent: true },
      { source: "/aluno", destination: "/minhas-inscricoes", permanent: true },
    ];
  },
};

export default nextConfig;
