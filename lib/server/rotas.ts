import "server-only";
import { segredoDeSessao } from "./config";
import { obterRepo } from "./get-repo";
import { respostaDeErro, respostaSistemaDesligado } from "./http";
import type { Repo } from "./repo";
import { autenticarEquipe, type Equipe } from "./staff-auth";

type ContextoRota<P> = { params: Promise<P> };

/** Rota aberta (site público). */
export function rotaPublica<P = Record<string, string>>(
  fn: (c: { req: Request; repo: Repo; segredo: string; params: P }) => Promise<Response>,
) {
  return async (req: Request, contexto: ContextoRota<P>): Promise<Response> => {
    try {
      const repo = obterRepo();
      const segredo = segredoDeSessao();
      if (!repo || !segredo) return respostaSistemaDesligado();
      return await fn({ req, repo, segredo, params: await contexto.params });
    } catch (erro) {
      return respostaDeErro(erro);
    }
  };
}

/** Rota da equipe do sindicato (login Google + lista de e-mails). */
export function rotaEquipe<P = Record<string, string>>(
  fn: (c: { req: Request; repo: Repo; equipe: Equipe; params: P }) => Promise<Response>,
) {
  return async (req: Request, contexto: ContextoRota<P>): Promise<Response> => {
    try {
      const auth = await autenticarEquipe(req);
      if (!auth.ok) return auth.resposta;
      const repo = obterRepo();
      if (!repo) return respostaSistemaDesligado();
      return await fn({ req, repo, equipe: auth.equipe, params: await contexto.params });
    } catch (erro) {
      return respostaDeErro(erro);
    }
  };
}
