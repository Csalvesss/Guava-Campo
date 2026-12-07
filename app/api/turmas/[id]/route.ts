import { json } from "@/lib/server/http";
import { rotaPublica } from "@/lib/server/rotas";
import { obterTurmaPublica } from "@/lib/server/services-publico";

export const dynamic = "force-dynamic";

export const GET = rotaPublica<{ id: string }>(async ({ repo, params }) => {
  const turma = await obterTurmaPublica(repo, params.id);
  if (!turma) return json({ ok: false, mensagem: "Turma não encontrada." }, 404);
  return json({ ok: true, turma });
});
