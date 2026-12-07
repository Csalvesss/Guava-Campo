"use client";

import { MessageCircle } from "lucide-react";
import { useCallback, useState } from "react";
import type { InscricaoPatch } from "@/lib/api-types";
import { apiEquipe, type Falha } from "@/lib/client/equipe";
import { mensagemParaAluno } from "@/lib/painel";
import type { Inscricao, Turma } from "@/lib/types";
import { linkWhatsapp } from "@/lib/validation";
import { usePainel } from "./contexto";
import { BotaoCarregando } from "./ui";

/** Muda uma inscrição no servidor e atualiza a tela com a resposta. */
export function useAtualizarInscricao() {
  const { guardarInscricao } = usePainel();
  return useCallback(
    async (id: string, patch: InscricaoPatch): Promise<Falha | null> => {
      const r = await apiEquipe.atualizarInscricao(id, patch);
      if (!r.ok) return r;
      guardarInscricao(r.dados.inscricao);
      return null;
    },
    [guardarInscricao],
  );
}

/** Endereço do site, para a mensagem do certificado. */
function enderecoDoSite(): string | undefined {
  return typeof window === "undefined" ? undefined : window.location.origin;
}

export function linkWhatsappDoAluno(inscricao: Inscricao, turma: Turma): string {
  return linkWhatsapp(inscricao.telefoneSnapshot, mensagemParaAluno(inscricao, turma, enderecoDoSite()));
}

export function BotaoWhatsapp({ inscricao, turma, rotulo = "WhatsApp" }: { inscricao: Inscricao; turma: Turma; rotulo?: string }) {
  return (
    <a
      href={linkWhatsappDoAluno(inscricao, turma)}
      target="_blank"
      rel="noopener noreferrer"
      className="btn btn-zap btn-sm"
      aria-label={`${rotulo}: mandar mensagem para ${inscricao.alunoNome}`}
    >
      <MessageCircle className="size-4" aria-hidden />
      {rotulo}
    </a>
  );
}

type Acao = "confirmar" | "espera" | "desistiu" | "voltar";

/** Botões de cada inscrição: confirmar, lista de espera, desistência e WhatsApp. */
export function AcoesDaInscricao({ inscricao, turma, vagas }: { inscricao: Inscricao; turma?: Turma; vagas: number }) {
  const atualizar = useAtualizarInscricao();
  const [pendente, setPendente] = useState<Acao | null>(null);
  const [falha, setFalha] = useState<Falha | null>(null);
  const status = inscricao.status;

  async function mudar(acao: Acao, patch: InscricaoPatch) {
    setPendente(acao);
    setFalha(null);
    setFalha(await atualizar(inscricao.id, patch));
    setPendente(null);
  }

  const semVaga = status === "lista_espera" && vagas <= 0;
  const ocupado = pendente !== null;

  return (
    <div className="flex flex-col gap-2 lg:items-end">
      <div className="flex flex-wrap gap-2 lg:justify-end">
        {status === "pendente" || status === "lista_espera" ? (
          <BotaoCarregando
            pendente={pendente === "confirmar"}
            disabled={ocupado || semVaga}
            onClick={() => void mudar("confirmar", { status: "confirmada" })}
            className="btn btn-primary btn-sm"
          >
            Confirmar vaga
          </BotaoCarregando>
        ) : null}
        {status === "pendente" ? (
          <BotaoCarregando
            pendente={pendente === "espera"}
            disabled={ocupado}
            onClick={() => void mudar("espera", { status: "lista_espera" })}
            className="btn btn-secondary btn-sm"
          >
            Lista de espera
          </BotaoCarregando>
        ) : null}
        {status === "desistente" ? (
          <BotaoCarregando
            pendente={pendente === "voltar"}
            disabled={ocupado}
            onClick={() => void mudar("voltar", { status: "pendente" })}
            className="btn btn-secondary btn-sm"
          >
            Voltar para análise
          </BotaoCarregando>
        ) : null}
        {turma && status !== "desistente" ? <BotaoWhatsapp inscricao={inscricao} turma={turma} /> : null}
        {status === "pendente" || status === "lista_espera" || status === "confirmada" ? (
          <BotaoCarregando
            pendente={pendente === "desistiu"}
            disabled={ocupado}
            onClick={() => void mudar("desistiu", { status: "desistente" })}
            className="btn btn-ghost btn-sm text-ink-3 hover:text-red-700"
          >
            Registrar desistência
          </BotaoCarregando>
        ) : null}
      </div>
      {semVaga ? <p className="hint">Turma completa. A confirmação depende da abertura de vaga.</p> : null}
      {falha ? <p className="field-error">{falha.mensagem}</p> : null}
    </div>
  );
}
