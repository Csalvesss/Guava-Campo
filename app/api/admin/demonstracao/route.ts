import { modoDoSistema } from "@/lib/server/config";
import { json } from "@/lib/server/http";
import { rotaEquipe } from "@/lib/server/rotas";

export const dynamic = "force-dynamic";

/** Só na demonstração: volta aos dados de exemplo. */
export const POST = rotaEquipe(async ({ repo }) => {
  if (modoDoSistema() !== "demonstracao" || !repo.resetarDemonstracao) {
    return json({ ok: false, mensagem: "Disponível só na demonstração." }, 403);
  }
  await repo.resetarDemonstracao();
  return json({ ok: true });
});
