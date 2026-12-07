import { json, lerCorpoJson } from "@/lib/server/http";
import { rotaEquipe } from "@/lib/server/rotas";
import { atualizarTurma, excluirTurma } from "@/lib/server/services-equipe";

export const dynamic = "force-dynamic";

export const PUT = rotaEquipe<{ id: string }>(async ({ req, repo, params }) => {
  const turma = await atualizarTurma(repo, params.id, await lerCorpoJson(req));
  return json({ ok: true, turma });
});

export const DELETE = rotaEquipe<{ id: string }>(async ({ repo, params }) => {
  await excluirTurma(repo, params.id);
  return json({ ok: true });
});
