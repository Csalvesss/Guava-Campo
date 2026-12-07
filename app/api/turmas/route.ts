import { json } from "@/lib/server/http";
import { rotaPublica } from "@/lib/server/rotas";
import { listarTurmasPublicas } from "@/lib/server/services-publico";

export const dynamic = "force-dynamic";

/** Turmas abertas para inscrição (sem dados pessoais). */
export const GET = rotaPublica(async ({ repo }) => {
  const turmas = await listarTurmasPublicas(repo);
  return json({ ok: true, turmas }, 200, { "Cache-Control": "public, max-age=0, s-maxage=30" });
});
