import { json, lerCorpoJson } from "@/lib/server/http";
import { rotaEquipe } from "@/lib/server/rotas";
import { atualizarInscricao } from "@/lib/server/services-equipe";

export const dynamic = "force-dynamic";

/** Situação, documentação, grupo, presença, evasão e aprovação. */
export const PATCH = rotaEquipe<{ id: string }>(async ({ req, repo, params }) => {
  const inscricao = await atualizarInscricao(repo, params.id, await lerCorpoJson(req));
  return json({ ok: true, inscricao });
});
