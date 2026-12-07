import { json, lerCorpoJson } from "@/lib/server/http";
import { rotaEquipe } from "@/lib/server/rotas";
import { emitirCertificado } from "@/lib/server/services-equipe";

export const dynamic = "force-dynamic";

/** Emite (ou reemite) o certificado, com o PDF do SENAR opcional (até 700 KB). */
export const POST = rotaEquipe(async ({ req, repo }) => {
  const certificado = await emitirCertificado(repo, await lerCorpoJson(req, 1024 * 1024));
  return json({ ok: true, certificado }, 201);
});
