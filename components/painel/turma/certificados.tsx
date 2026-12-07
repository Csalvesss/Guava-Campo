"use client";

import { useState, type ChangeEvent } from "react";
import { FREQUENCIA_MINIMA, ultimoDia } from "@/lib/business-rules";
import { apiEquipe, type Falha } from "@/lib/client/equipe";
import { diaLocal, formatFullDate } from "@/lib/dates";
import { participantes, situacaoDoCertificado } from "@/lib/painel";
import type { Certificado, Inscricao, Turma } from "@/lib/types";
import { useDados, useHoje, usePainel } from "../contexto";
import { BotaoCarregando, MensagemDeFalha, Status, Vazio } from "../ui";

const TAMANHO_MAXIMO = 700 * 1024;
const TIPOS = ["application/pdf", "image/png", "image/jpeg"];

interface ArquivoEnviado {
  nome: string;
  mime: string;
  base64: string;
}

function lerArquivo(arquivo: File): Promise<ArquivoEnviado> {
  return new Promise((resolver, rejeitar) => {
    const leitor = new FileReader();
    leitor.onload = () => {
      const texto = String(leitor.result ?? "");
      resolver({ nome: arquivo.name, mime: arquivo.type, base64: texto.slice(texto.indexOf(",") + 1) });
    };
    leitor.onerror = () => rejeitar(leitor.error);
    leitor.readAsDataURL(arquivo);
  });
}

function falhaLocal(mensagem: string): Falha {
  return { ok: false, status: 400, titulo: "Verifique o arquivo", mensagem };
}

/** Emite (ou troca o arquivo de) um certificado e atualiza a tela como o servidor fez. */
function useEmitir() {
  const { guardarCertificado, guardarInscricao } = usePainel();
  return async (inscricao: Inscricao, arquivo: ArquivoEnviado | null): Promise<Falha | null> => {
    const r = await apiEquipe.emitirCertificado(inscricao.id, arquivo);
    if (!r.ok) return r;
    const certificado = r.dados.certificado;
    guardarCertificado(certificado);
    guardarInscricao({
      ...inscricao,
      status: "concluida",
      certificadoEmitido: true,
      certificadoId: certificado.id,
      certificadoCodigoValidacao: certificado.codigo,
    });
    return null;
  };
}

export function AbaCertificados({ turma, inscricoes }: { turma: Turma; inscricoes: Inscricao[] }) {
  const dados = useDados();
  const hoje = useHoje();
  const emitir = useEmitir();
  const [emitindoTodos, setEmitindoTodos] = useState(false);
  const [falhaGeral, setFalhaGeral] = useState<Falha | null>(null);

  const lista = participantes(inscricoes);
  const terminou = (ultimoDia(turma) ?? "9999") < diaLocal(hoje);
  const prontos = lista.filter((i) => i.aptoCertificado && !i.certificadoEmitido);
  const certificadoDe = (i: Inscricao) => dados.certificados.find((c) => c.id === i.certificadoId || c.inscricaoId === i.id);

  async function emitirTodos() {
    setEmitindoTodos(true);
    setFalhaGeral(null);
    for (const i of prontos) {
      const falha = await emitir(i, null);
      if (falha) {
        setFalhaGeral(falha);
        break;
      }
    }
    setEmitindoTodos(false);
  }

  if (lista.length === 0) {
    return <Vazio titulo="Nenhum aluno confirmado" texto="Os certificados são listados após a realização das aulas." />;
  }

  return (
    <div>
      <p className="max-w-3xl text-ink-2">
        Têm direito ao certificado os alunos com {FREQUENCIA_MINIMA}% de presença e aprovados pelo instrutor. Envie o PDF oficial do
        SENAR de cada aluno; até o recebimento, é possível liberar um certificado provisório.
      </p>

      {prontos.length > 0 ? (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <BotaoCarregando pendente={emitindoTodos} onClick={() => void emitirTodos()} className="btn btn-primary">
            Liberar provisório para {prontos.length} {prontos.length === 1 ? "aluno" : "alunos"}
          </BotaoCarregando>
          <span className="hint">O aluno faz o download em “Minhas inscrições”, no site.</span>
        </div>
      ) : null}
      <MensagemDeFalha falha={falhaGeral} className="mt-4" />

      <ul className="card mt-5 divide-y divide-line overflow-hidden">
        {lista.map((i) => (
          <LinhaDeCertificado
            key={i.id}
            inscricao={i}
            certificado={certificadoDe(i)}
            terminou={terminou}
            emitir={emitir}
            bloqueado={emitindoTodos}
          />
        ))}
      </ul>
    </div>
  );
}

function LinhaDeCertificado({
  inscricao,
  certificado,
  terminou,
  emitir,
  bloqueado,
}: {
  inscricao: Inscricao;
  certificado: Certificado | undefined;
  terminou: boolean;
  emitir: (inscricao: Inscricao, arquivo: ArquivoEnviado | null) => Promise<Falha | null>;
  bloqueado: boolean;
}) {
  const [pendente, setPendente] = useState<"emitir" | "enviar" | "baixar" | null>(null);
  const [falha, setFalha] = useState<Falha | null>(null);
  const situacao = situacaoDoCertificado(inscricao, terminou);
  const pronto = inscricao.aptoCertificado;
  const ocupado = bloqueado || pendente !== null;

  async function executar(tipo: "emitir" | "enviar" | "baixar", fn: () => Promise<Falha | null>) {
    setPendente(tipo);
    setFalha(null);
    setFalha(await fn());
    setPendente(null);
  }

  async function aoEscolherArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    evento.target.value = "";
    if (!arquivo) return;
    if (!TIPOS.includes(arquivo.type)) return setFalha(falhaLocal("Envie o certificado em PDF, PNG ou JPG."));
    if (arquivo.size > TAMANHO_MAXIMO) return setFalha(falhaLocal("O arquivo excede 700 KB. Reduza o tamanho do PDF e tente novamente."));
    await executar("enviar", async () => emitir(inscricao, await lerArquivo(arquivo)));
  }

  return (
    <li className="flex flex-col gap-3 p-4 sm:px-6 lg:flex-row lg:items-center lg:gap-6">
      <div className="min-w-0 flex-1">
        <p className="font-bold text-ink">{inscricao.alunoNome}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
          {certificado ? (
            <Status tom={certificado.arquivoId ? "verde" : "amarelo"}>
              {certificado.arquivoId ? "PDF do SENAR enviado" : "Provisório: aguardando o PDF do SENAR"}
            </Status>
          ) : (
            <Status tom={situacao.tom}>{situacao.texto}</Status>
          )}
          {certificado ? (
            <span className="text-sm text-ink-3">
              Código {certificado.codigo} · {formatFullDate(certificado.emitidoEm)}
            </span>
          ) : null}
        </div>
        {falha ? <p className="field-error">{falha.mensagem}</p> : null}
      </div>

      {pronto ? (
        <div className="flex flex-wrap gap-2 lg:justify-end">
          <label
            className={`btn btn-sm has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-400 ${
              certificado?.arquivoId ? "btn-ghost" : "btn-primary"
            } ${ocupado ? "pointer-events-none opacity-55" : ""}`}
          >
            <input
              type="file"
              accept="application/pdf,image/png,image/jpeg"
              className="sr-only"
              disabled={ocupado}
              onChange={(e) => void aoEscolherArquivo(e)}
            />
            {pendente === "enviar" ? "Enviando…" : certificado?.arquivoId ? "Trocar PDF" : "Enviar PDF do SENAR"}
          </label>
          {certificado ? (
            <BotaoCarregando
              pendente={pendente === "baixar"}
              disabled={ocupado}
              onClick={() => void executar("baixar", () => apiEquipe.baixarCertificado(certificado.id))}
              className="btn btn-secondary btn-sm"
            >
              Baixar
            </BotaoCarregando>
          ) : (
            <BotaoCarregando
              pendente={pendente === "emitir"}
              disabled={ocupado}
              onClick={() => void executar("emitir", () => emitir(inscricao, null))}
              className="btn btn-secondary btn-sm"
            >
              Liberar provisório
            </BotaoCarregando>
          )}
        </div>
      ) : null}
    </li>
  );
}
