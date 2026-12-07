import { json, lerCorpoJson } from "@/lib/server/http";
import { rotaEquipe } from "@/lib/server/rotas";
import { cadastrarAluno } from "@/lib/server/services-equipe";

export const dynamic = "force-dynamic";

export const POST = rotaEquipe(async ({ req, repo }) => {
  const aluno = await cadastrarAluno(repo, await lerCorpoJson(req));
  return json({ ok: true, aluno }, 201);
});
