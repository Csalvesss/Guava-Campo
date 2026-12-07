import { json, lerCorpoJson } from "@/lib/server/http";
import { rotaEquipe } from "@/lib/server/rotas";
import { importarAlunos } from "@/lib/server/services-equipe";

export const dynamic = "force-dynamic";

export const POST = rotaEquipe(async ({ req, repo }) => {
  const resultado = await importarAlunos(repo, await lerCorpoJson(req, 2 * 1024 * 1024));
  return json({ ok: true, resultado });
});
