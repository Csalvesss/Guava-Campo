"use client";

import Link from "next/link";
import { CheckCircle2, Plus } from "lucide-react";
import { useMemo } from "react";
import { resumirSindicato } from "@/lib/business-rules";
import { FUSO, diaLocal, formatLongDate } from "@/lib/dates";
import { calendarioDoInicio, periodoDasDatas } from "@/lib/format";
import { daTurma, grupoDaTurma, ocupadas, ordenarTurmas, pendencias, rotuloDaTurma, type Pendencia } from "@/lib/painel";
import type { Turma } from "@/lib/types";
import { useDados, useHoje } from "./contexto";
import { Barra, Numeros, Pagina, Status } from "./ui";

const horaEmBrasilia = new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: FUSO });

function saudacao(agora: Date): string {
  const hora = Number(horaEmBrasilia.format(agora));
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

const corDoPonto: Record<Pendencia["tom"], string> = {
  vermelho: "bg-red-600",
  amarelo: "bg-accent-400",
  azul: "bg-sky-600",
};

export function Inicio() {
  const dados = useDados();
  const hoje = useHoje();

  const resumo = useMemo(() => resumirSindicato(dados.turmas, dados.inscricoes, dados.alunos, hoje), [dados, hoje]);
  const lista = useMemo(() => pendencias(dados.turmas, dados.inscricoes, hoje), [dados, hoje]);
  const proximas = useMemo(
    () =>
      ordenarTurmas(dados.turmas, hoje)
        .filter((t) => {
          const g = grupoDaTurma(t, hoje);
          return g === "proximas" || g === "andamento";
        })
        .slice(0, 6),
    [dados.turmas, hoje],
  );
  const ano = diaLocal(hoje).slice(0, 4);
  const certificadosDoAno = dados.certificados.filter((c) => diaLocal(c.emitidoEm).startsWith(ano)).length;

  return (
    <Pagina
      titulo={saudacao(hoje)}
      descricao={maiuscula(formatLongDate(hoje))}
      acoes={
        <Link href="/sindicato/turmas/nova" className="btn btn-primary">
          <Plus className="size-5" aria-hidden />
          Nova turma
        </Link>
      }
    >
      <Numeros
        itens={[
          { rotulo: "Turmas abertas", valor: resumo.turmasAbertas, detalhe: "recebendo inscrição", href: "/sindicato/turmas" },
          { rotulo: "Para confirmar", valor: resumo.aguardandoConfirmacao, detalhe: "inscrições novas", href: "/sindicato/inscricoes" },
          { rotulo: "Alunos", valor: resumo.alunosCadastrados, detalhe: "cadastrados", href: "/sindicato/alunos" },
          { rotulo: "Certificados", valor: certificadosDoAno, detalhe: `emitidos em ${ano}` },
        ]}
      />

      <section aria-labelledby="pendencias" className="mt-10">
        <h2 id="pendencias" className="text-2xl">
          Para resolver
        </h2>
        {lista.length === 0 ? (
          <div className="card mt-4 flex items-center gap-3 p-5 text-brand-900">
            <CheckCircle2 className="size-6 shrink-0 text-brand-600" aria-hidden />
            <p className="font-semibold">Tudo em dia. Nenhuma pendência agora.</p>
          </div>
        ) : (
          <ul className="card mt-4 divide-y divide-line overflow-hidden">
            {lista.map((p) => (
              <li key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-6 sm:px-6 sm:py-5">
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <span className={`mt-2 size-2.5 shrink-0 rounded-full ${corDoPonto[p.tom]}`} aria-hidden />
                  <div className="min-w-0">
                    <p className="font-bold text-ink">{p.titulo}</p>
                    <p className="text-ink-2">{p.texto}</p>
                  </div>
                </div>
                <Link href={p.href} className="btn btn-secondary btn-sm shrink-0 self-start sm:self-center">
                  {p.acao}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="proximas" className="mt-10">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="proximas" className="text-2xl">
            Agenda de turmas
          </h2>
          <Link href="/sindicato/turmas" className="link text-[0.9375rem]">
            Ver todas
          </Link>
        </div>
        {proximas.length === 0 ? (
          <p className="mt-4 text-ink-2">Nenhuma turma marcada. Crie a próxima em “Nova turma”.</p>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {proximas.map((t) => (
              <li key={t.id}>
                <CartaoDeTurma turma={t} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </Pagina>
  );
}

function CartaoDeTurma({ turma }: { turma: Turma }) {
  const dados = useDados();
  const hoje = useHoje();
  const calendario = calendarioDoInicio(turma.encontros);
  const ocupacao = ocupadas(daTurma(turma.id, dados.inscricoes));
  const situacao = rotuloDaTurma(turma, hoje);
  const cheia = ocupacao >= turma.capacidade;

  return (
    <Link
      href={`/sindicato/turmas/${encodeURIComponent(turma.id)}`}
      className="card group flex h-full gap-4 p-5 transition-shadow hover:shadow-[var(--shadow-pop)]"
    >
      <div className="w-12 shrink-0 text-center" aria-hidden>
        <p className="text-xs font-bold text-ink-3 uppercase">{calendario?.semana ?? "–"}</p>
        <p className="font-display text-[2rem] leading-none font-semibold text-brand-900">{calendario?.dia ?? "?"}</p>
        <p className="text-sm font-semibold text-ink-3">{calendario?.mes ?? ""}</p>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-lg leading-snug group-hover:text-brand-700">{turma.cursoNome}</h3>
        <p className="mt-0.5 text-[0.9375rem] text-ink-3">
          {periodoDasDatas(turma.encontros)} · {turma.local}
        </p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <Status tom={situacao.tom}>{situacao.texto}</Status>
          <span className="text-[0.9375rem] font-semibold text-ink-2 tabular-nums">
            {ocupacao} de {turma.capacidade}
          </span>
        </div>
        <div className="mt-2">
          <Barra valor={ocupacao} max={turma.capacidade} tom={cheia ? "amarelo" : "verde"} />
        </div>
      </div>
    </Link>
  );
}
