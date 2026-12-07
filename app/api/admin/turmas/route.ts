import { json, lerCorpoJson } from "@/lib/server/http";
import { rotaEquipe } from "@/lib/server/rotas";
import { criarTurma } from "@/lib/server/services-equipe";

export const dynamic = "force-dynamic";

export const POST = rotaEquipe(async ({ req, repo }) => {
  const turma = await criarTurma(repo, await lerCorpoJson(req));
  return json({ ok: true, turma }, 201);
});
