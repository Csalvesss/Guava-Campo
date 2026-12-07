"use client";

import Link from "next/link";
import { CheckCircle2, Circle, CircleDashed, FileSpreadsheet, Printer } from "lucide-react";
import type { ReactNode } from "react";
import { FREQUENCIA_MINIMA, PRAZO_PRESTACAO_DIAS, prazoPrestacao, ultimoDia } from "@/lib/business-rules";
import { apiEquipe } from "@/lib/client/equipe";
import { baixarPlanilha } from "@/lib/client/planilha";
import { diaLocal, diaParaBr, formatFullDate } from "@/lib/dates";
import {
  diasDeAula,
  diasLancados,
  nomeDeArquivo,
  participantes,
  planilhaDoQuadro,
  quadroDaTurma,
  textoDoPrazo,
  turmaParaInput,
} from "@/lib/painel";
import type { Inscricao, Turma } from "@/lib/types";
import { useHoje, usePainel } from "../contexto";
import { BotaoCarregando, Mensagem, MensagemDeFalha, Numeros, Status, useAcao } from "../ui";

type Estado = "feito" | "pendente" | "no-sicp";

function Passo({
  numero,
  estado,
  titulo,
  children,
  acoes,
}: {
  numero: number;
  estado: Estado;
  titulo: string;
  children?: ReactNode;
  acoes?: ReactNode;
}) {
  const Icone = estado === "feito" ? CheckCircle2 : estado === "no-sicp" ? CircleDashed : Circle;
  return (
    <li className="flex gap-4 p-4 sm:px-6 sm:py-5">
      <Icone
        role="img"
        className={`mt-0.5 size-6 shrink-0 ${estado === "feito" ? "text-brand-600" : "text-line-2"}`}
        aria-label={estado === "feito" ? "Feito" : estado === "no-sicp" ? "Pendente no SICP" : "Pendente"}
      />
      <div className="min-w-0 flex-1">
        <p className="font-bold text-ink">
          <span className="text-ink-3 tabular-nums">{numero}.</span> {titulo}
        </p>
        {children ? <div className="mt-0.5 text-ink-2">{children}</div> : null}
        {acoes ? <div className="mt-3 flex flex-wrap gap-2">{acoes}</div> : null}
      </div>
    </li>
  );
}

export function AbaPrestacao({
  turma,
  inscricoes,
  irPara,
}: {
  turma: Turma;
  inscricoes: Inscricao[];
  irPara: (aba: "presenca" | "certificados") => void;
}) {
  const hoje = useHoje();
  const { guardarTurma } = usePainel();
  const { executar, pendente, falha } = useAcao();

  const hojeDia = diaLocal(hoje);
  const prazo = prazoPrestacao(turma, hoje);
  const fim = ultimoDia(turma);
  const terminou = fim !== null && fim < hojeDia;
  const enviada = turma.prestacaoEnviadaEm;
  const quadro = quadroDaTurma(turma, inscricoes);
  const lista = participantes(inscricoes);
  const dias = diasDeAula(turma);
  const lancados = diasLancados(lista);
  const diasLancadosNaTurma = dias.filter((d) => lancados.has(d.dia)).length;
  const presencaCompleta = lista.length > 0 && diasLancadosNaTurma === dias.length;
  const esperandoAprovacao = lista.filter((i) => !i.evadido && i.percentualFrequencia >= FREQUENCIA_MINIMA && !i.aprovadoInstrutor).length;
  const paraEmitir = lista.filter((i) => i.aptoCertificado && !i.certificadoEmitido).length;
  const emitidos = lista.filter((i) => i.certificadoEmitido).length;

  async function marcarEnviada(enviou: boolean) {
    await executar(async () => {
      const r = await apiEquipe.atualizarTurma(
        turma.id,
        turmaParaInput(turma, { prestacaoEnviadaEm: enviou ? new Date().toISOString() : null }),
      );
      if (!r.ok) return r;
      guardarTurma(r.dados.turma);
      return null;
    });
  }

  if (!prazo) {
    const motivo =
      turma.status === "cancelada"
        ? "Turma cancelada: não há prestação de contas."
        : dias.length === 0
          ? "Cadastre os dias de aula para o cálculo do prazo."
          : "A prestação de contas é iniciada após a aprovação da turma pelo SENAR e a realização das aulas. Altere a situação para Confirmada em “Editar turma”.";
    return (
      <div className="card p-5 sm:p-6">
        <p className="text-ink-2">{motivo}</p>
      </div>
    );
  }

  const situacao = textoDoPrazo(prazo);

  return (
    <div className="space-y-10">
      <section aria-label="Prazo" className="card p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-ink-3">Data limite no SICP</p>
            <p className="font-display text-[2.25rem] leading-tight font-semibold text-brand-950 tabular-nums">{diaParaBr(prazo.prazo)}</p>
            <p className="text-ink-2">
              {PRAZO_PRESTACAO_DIAS} dias depois do último dia de aula ({diaParaBr(prazo.fim)}).
            </p>
            <div className="mt-2">
              {enviada ? (
                <Status tom="verde">Enviada em {formatFullDate(enviada)}</Status>
              ) : terminou ? (
                <Status tom={situacao.tom}>{situacao.texto}</Status>
              ) : (
                <Status tom="cinza">O prazo é contado a partir do último dia de aula</Status>
              )}
            </div>
          </div>
          <div className="shrink-0">
            {enviada ? (
              <BotaoCarregando pendente={pendente} onClick={() => void marcarEnviada(false)} className="btn btn-ghost">
                Desfazer envio
              </BotaoCarregando>
            ) : (
              <BotaoCarregando pendente={pendente} disabled={!terminou} onClick={() => void marcarEnviada(true)} className="btn btn-primary">
                Marcar como enviada no SICP
              </BotaoCarregando>
            )}
          </div>
        </div>
        {prazo.situacao === "vencido" ? (
          <Mensagem tom="erro" titulo="Prazo vencido" className="mt-5">
            Enquanto a prestação não for enviada, o SICP bloqueia o Sindicato: não é possível cadastrar participantes, enviar
            propostas ou receber recursos.
          </Mensagem>
        ) : null}
        <MensagemDeFalha falha={falha} className="mt-4" />
      </section>

      <section aria-labelledby="quadro">
        <h3 id="quadro" className="text-xl">
          Quadro de participantes
        </h3>
        <p className="hint mt-1">Os mesmos números que o SICP mostra no quadro de frequência e na prestação.</p>
        <div className="mt-3">
          <Numeros
            itens={[
              { rotulo: "Previstos", valor: quadro.previstos },
              { rotulo: "Inscritos", valor: quadro.inscritos },
              { rotulo: "Aprovados", valor: quadro.aprovados },
              { rotulo: "Reprovados", valor: quadro.reprovados, detalhe: quadro.evadidos ? `${quadro.evadidos} evadidos` : undefined },
            ]}
          />
        </div>
      </section>

      <section aria-labelledby="passos">
        <h3 id="passos" className="text-xl">
          Passo a passo
        </h3>
        <p className="hint mt-1">Na ordem exigida pelo SICP: primeiro o quadro de frequência, depois a prestação.</p>
        <ol className="card mt-3 divide-y divide-line overflow-hidden">
          <Passo
            numero={1}
            estado={presencaCompleta ? "feito" : "pendente"}
            titulo="Presença de todos os dias"
            acoes={
              presencaCompleta ? undefined : (
                <button type="button" onClick={() => irPara("presenca")} className="btn btn-secondary btn-sm">
                  Lançar presença
                </button>
              )
            }
          >
            {diasLancadosNaTurma} de {dias.length} {dias.length === 1 ? "dia lançado" : "dias lançados"} aqui no painel.
          </Passo>
          <Passo
            numero={2}
            estado={terminou && presencaCompleta && esperandoAprovacao === 0 ? "feito" : "pendente"}
            titulo="Aprovação do instrutor"
            acoes={
              esperandoAprovacao > 0 ? (
                <button type="button" onClick={() => irPara("presenca")} className="btn btn-secondary btn-sm">
                  Marcar aprovação
                </button>
              ) : undefined
            }
          >
            {esperandoAprovacao > 0
              ? `${esperandoAprovacao} ${esperandoAprovacao === 1 ? "aluno com 100% de presença espera" : "alunos com 100% de presença esperam"} a aprovação.`
              : `${quadro.aprovados} ${quadro.aprovados === 1 ? "aprovado" : "aprovados"} e ${quadro.reprovados} ${quadro.reprovados === 1 ? "reprovado" : "reprovados"}.`}
          </Passo>
          <Passo
            numero={3}
            estado="no-sicp"
            titulo="Quadro de Frequência e Aprovação no SICP"
            acoes={
              <>
                <button
                  type="button"
                  onClick={() => baixarPlanilha(nomeDeArquivo("quadro", turma.cursoNome), planilhaDoQuadro(turma, inscricoes))}
                  className="btn btn-secondary btn-sm"
                >
                  <FileSpreadsheet className="size-4" aria-hidden />
                  Baixar quadro
                </button>
                <Link href={`/sindicato/turmas/${encodeURIComponent(turma.id)}/lista-de-presenca`} className="btn btn-secondary btn-sm">
                  <Printer className="size-4" aria-hidden />
                  Lista de presença
                </Link>
              </>
            }
          >
            Lance cada aluno no SICP (1º e 2º período de cada dia, evasão e aprovação) e anexe o PDF da folha de presença assinada.
          </Passo>
          <Passo
            numero={4}
            estado={paraEmitir === 0 && (emitidos > 0 || quadro.aprovados === 0) && terminou ? "feito" : "pendente"}
            titulo="Certificados"
            acoes={
              paraEmitir > 0 ? (
                <button type="button" onClick={() => irPara("certificados")} className="btn btn-secondary btn-sm">
                  Emitir certificados
                </button>
              ) : undefined
            }
          >
            {paraEmitir > 0
              ? `${paraEmitir} ${paraEmitir === 1 ? "certificado pronto" : "certificados prontos"} para emitir.`
              : `${emitidos} ${emitidos === 1 ? "certificado emitido" : "certificados emitidos"}.`}
          </Passo>
          <Passo numero={5} estado={enviada ? "feito" : "no-sicp"} titulo="Notas, recibos e envio da prestação">
            No SICP, lance as despesas em cada aba e anexe o PDF de cada uma. A aba Outras Despesas (15%) já vem pronta. O botão
            Enviar só funciona depois do quadro de frequência.
          </Passo>
        </ol>
      </section>
    </div>
  );
}
