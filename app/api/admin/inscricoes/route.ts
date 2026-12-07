import { json, lerCorpoJson } from "@/lib/server/http";
import { rotaEquipe } from "@/lib/server/rotas";
import { inscreverPelaEquipe } from "@/lib/server/services-equipe";

export const dynamic = "force-dynamic";

/** A equipe faz a inscrição pelo aluno. */
export const POST = rotaEquipe(async ({ req, repo }) => {
  const { aluno, inscricao } = await inscreverPelaEquipe(repo, await lerCorpoJson(req));
  return json({ ok: true, aluno, inscricao }, 201);
});
