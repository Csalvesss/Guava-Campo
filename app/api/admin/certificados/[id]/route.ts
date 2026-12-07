import { json, respostaDeArquivo } from "@/lib/server/http";
import { rotaEquipe } from "@/lib/server/rotas";
import { arquivoDoCertificado } from "@/lib/server/services-publico";

export const dynamic = "force-dynamic";

export const GET = rotaEquipe<{ id: string }>(async ({ repo, params }) => {
  const arquivo = await arquivoDoCertificado(repo, params.id, null);
  if (!arquivo) return json({ ok: false, mensagem: "Certificado não encontrado." }, 404);
  return respostaDeArquivo(arquivo);
});
