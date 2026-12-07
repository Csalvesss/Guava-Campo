import { json, respostaDeArquivo } from "@/lib/server/http";
import { rotaPublica } from "@/lib/server/rotas";
import { arquivoDoCertificado } from "@/lib/server/services-publico";
import { tokenDoCabecalho, verificarTokenAluno } from "@/lib/server/student-token";

export const dynamic = "force-dynamic";

/** O aluno baixa o próprio certificado. */
export const GET = rotaPublica<{ id: string }>(async ({ req, repo, segredo, params }) => {
  const token = tokenDoCabecalho(req);
  const alunoId = token ? verificarTokenAluno(token, segredo) : null;
  if (!alunoId) return json({ ok: false, mensagem: "Acesso expirado. Faça a consulta novamente com CPF e data de nascimento." }, 401);

  const arquivo = await arquivoDoCertificado(repo, params.id, alunoId);
  if (!arquivo) return json({ ok: false, mensagem: "Certificado não encontrado." }, 404);
  return respostaDeArquivo(arquivo);
});
