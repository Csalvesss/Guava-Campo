import { chaveDeTentativa, ipDoCliente, json, lerCorpoJson, respostaMuitasTentativas } from "@/lib/server/http";
import { rotaPublica } from "@/lib/server/rotas";
import { consultarPorAlunoId, consultarPorCpf } from "@/lib/server/services-publico";
import { tokenDoCabecalho, verificarTokenAluno } from "@/lib/server/student-token";
import { somenteDigitos } from "@/lib/validation";

export const dynamic = "force-dynamic";

const DEZ_MINUTOS = 10 * 60 * 1000;
const UMA_HORA = 60 * 60 * 1000;

/** Consulta com CPF e data de nascimento. Devolve o acesso que o celular guarda. */
export const POST = rotaPublica(async ({ req, repo, segredo }) => {
  const corpo = await lerCorpoJson(req);
  const ip = ipDoCliente(req);
  if (!(await repo.registrarTentativa(chaveDeTentativa("cons-ip", ip, segredo), 10, DEZ_MINUTOS))) {
    return respostaMuitasTentativas();
  }
  // Limite por CPF também, para ninguém ficar testando datas de nascimento.
  const cpf = somenteDigitos(String((corpo as { cpf?: unknown })?.cpf ?? ""));
  if (cpf && !(await repo.registrarTentativa(chaveDeTentativa("cons-cpf", cpf, segredo), 10, UMA_HORA))) {
    return respostaMuitasTentativas();
  }

  const resultado = await consultarPorCpf(repo, corpo, segredo);
  return json(resultado, resultado.ok ? 200 : 404);
});

/** Consulta com o acesso já guardado no celular. */
export const GET = rotaPublica(async ({ req, repo, segredo }) => {
  const token = tokenDoCabecalho(req);
  const alunoId = token ? verificarTokenAluno(token, segredo) : null;
  if (!alunoId) return json({ ok: false, mensagem: "Acesso expirado. Consulte novamente com CPF e data de nascimento." }, 401);

  const aluno = await consultarPorAlunoId(repo, alunoId);
  if (!aluno) return json({ ok: false, mensagem: "Cadastro não encontrado." }, 404);
  return json({ ok: true, aluno });
});
