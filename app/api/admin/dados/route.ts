import { modoDoSistema } from "@/lib/server/config";
import { json } from "@/lib/server/http";
import { rotaEquipe } from "@/lib/server/rotas";
import { dadosDoPainel } from "@/lib/server/services-equipe";

export const dynamic = "force-dynamic";

/** Tudo o que o painel precisa: turmas, inscrições, alunos e certificados. */
export const GET = rotaEquipe(async ({ repo }) => {
  return json(await dadosDoPainel(repo, modoDoSistema()));
});
