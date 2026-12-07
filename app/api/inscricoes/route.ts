import { chaveDeTentativa, ipDoCliente, json, lerCorpoJson, respostaMuitasTentativas } from "@/lib/server/http";
import { rotaPublica } from "@/lib/server/rotas";
import { inscreverPeloSite } from "@/lib/server/services-publico";
import { somenteDigitos } from "@/lib/validation";

export const dynamic = "force-dynamic";

const DEZ_MINUTOS = 10 * 60 * 1000;
const UMA_HORA = 60 * 60 * 1000;

/** Inscrição pelo site, sem login. */
export const POST = rotaPublica(async ({ req, repo, segredo }) => {
  const corpo = await lerCorpoJson(req);

  const ip = ipDoCliente(req);
  if (!(await repo.registrarTentativa(chaveDeTentativa("insc-ip", ip, segredo), 12, DEZ_MINUTOS))) {
    return respostaMuitasTentativas();
  }
  const cpf = somenteDigitos(String((corpo as { cpf?: unknown })?.cpf ?? ""));
  if (cpf && !(await repo.registrarTentativa(chaveDeTentativa("insc-cpf", cpf, segredo), 8, UMA_HORA))) {
    return respostaMuitasTentativas();
  }

  const resultado = await inscreverPeloSite(repo, corpo, segredo);
  return json(resultado, resultado.ok ? 201 : resultado.erros ? 400 : 409);
});
