import type { SessaoEquipe } from "@/lib/api-types";
import { modoDoSistema } from "@/lib/server/config";
import { json } from "@/lib/server/http";
import { autenticarEquipe } from "@/lib/server/staff-auth";

export const dynamic = "force-dynamic";

/** Diz se quem está no navegador pode usar o painel. */
export async function GET(req: Request) {
  const modo = modoDoSistema();
  const auth = await autenticarEquipe(req);
  if (auth.ok) {
    const sessao: SessaoEquipe = { modo, autorizado: true, email: auth.equipe.demonstracao ? null : auth.equipe.email };
    return json(sessao);
  }
  const corpo = (await auth.resposta.json()) as { mensagem?: string };
  const sessao: SessaoEquipe = { modo, autorizado: false, email: null, mensagem: corpo.mensagem };
  return json(sessao, auth.resposta.status);
}
