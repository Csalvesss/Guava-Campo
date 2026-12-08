import { emailsAutorizados, modoDoSistema, segredoDeSessao } from "@/lib/server/config";
import { diagnosticarBanco, type DiagnosticoDoBanco } from "@/lib/server/firestore-repo";
import { json } from "@/lib/server/http";

export const dynamic = "force-dynamic";

/*
 * Verificação de funcionamento para quem mantém o site: diz se cada peça da
 * configuração está presente e funcionando, sem mostrar nenhum valor (chave,
 * segredo, e-mails) nem dado de participante. O teste do banco fica guardado
 * por um minuto para que chamadas repetidas não gerem leituras.
 */

const VALIDADE_MS = 60_000;
type Guardado = { em: number; resultado: DiagnosticoDoBanco };
const globais = globalThis as { __guavaSaude?: Guardado };

async function bancoComCache(): Promise<DiagnosticoDoBanco> {
  const guardado = globais.__guavaSaude;
  if (guardado && Date.now() - guardado.em < VALIDADE_MS) return guardado.resultado;
  const resultado = await diagnosticarBanco();
  globais.__guavaSaude = { em: Date.now(), resultado };
  return resultado;
}

export async function GET() {
  const modo = modoDoSistema();
  const banco: DiagnosticoDoBanco | null = modo === "producao" ? await bancoComCache() : null;
  const ok = modo === "demonstracao" || (banco?.banco === "ok" && segredoDeSessao() !== null);
  return json(
    {
      ok,
      modo,
      node: process.version,
      segredoDeSessao: segredoDeSessao() !== null,
      equipeConfigurada: emailsAutorizados().length > 0,
      ...(banco ?? {}),
    },
    ok ? 200 : 503,
  );
}
