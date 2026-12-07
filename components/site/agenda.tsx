import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import type { TurmaPublica } from "@/lib/api-types";
import {
  calendarioDoInicio,
  contagemParaInicio,
  diasPorExtenso,
  horarioDoDia,
  horariosDaTurma,
  resumoDosDias,
  situacaoDasVagas,
  type TomVagas,
} from "@/lib/format";
import { cursoTipoCurto, type CursoTipo, type Encontro } from "@/lib/types";

/*
 * A agenda de turmas: cada turma é uma linha com a data do primeiro dia em
 * destaque à esquerda, como no quadro de cursos do Sindicato. A data fica
 * oculta para leitores de tela porque os detalhes repetem a informação por
 * extenso.
 */

const corDasVagas: Record<TomVagas, string> = {
  livre: "text-brand-700",
  poucas: "text-accent-700",
  cheia: "text-ink-3",
};

/** Coluna de data: o dia em numeral grande, o mês abreviado e o dia da semana. */
export function DataDaTurma({ encontros }: { encontros: Encontro[] }) {
  const cal = calendarioDoInicio(encontros);
  return (
    <div className="w-[3.75rem] shrink-0 sm:w-20" aria-hidden>
      {cal ? (
        <>
          <span className="block font-display text-[3rem] leading-[0.8] font-semibold text-brand-600 sm:text-[4rem]">
            {cal.dia}
          </span>
          <span className="mt-2.5 block font-bold text-brand-950">{cal.mesAbreviado}</span>
          <span className="block text-[0.9375rem] text-ink-3">{cal.diaDaSemana}</span>
        </>
      ) : null}
    </div>
  );
}

/** Situação das vagas em texto colorido, com um ponto. */
export function SeloVagas({ vagas }: { vagas: number }) {
  const s = situacaoDasVagas(vagas);
  return <span className={`status ${corDasVagas[s.tom]}`}>{s.texto}</span>;
}

/** "Formação profissional, 24 horas" */
export function TipoECarga({ tipoCurso, cargaHoraria }: { tipoCurso?: CursoTipo; cargaHoraria: number }) {
  return (
    <p className="mt-1 font-semibold text-ink-3">
      {tipoCurso ? `${cursoTipoCurto[tipoCurso]}, ${cargaHoraria} horas` : `${cargaHoraria} horas`}
    </p>
  );
}

type DadosDetalhes = Pick<TurmaPublica, "encontros" | "local" | "endereco" | "mapsUrl"> & { municipio?: string };

/** Quando, em que horário e onde: cada item com um ícone que ajuda a reconhecer a informação. */
export function DetalhesTurma({ turma }: { turma: DadosDetalhes }) {
  const horario = horarioDoDia(turma.encontros);
  const primeiro = turma.encontros[0];
  const periodos = primeiro?.horarioManha && primeiro?.horarioTarde ? horariosDaTurma(turma.encontros) : null;
  const ondeComplemento = turma.endereco ?? turma.municipio;

  return (
    <dl className="grid gap-4">
      <div className="flex gap-3">
        <dt className="mt-0.5 text-brand-600">
          <CalendarDays className="size-6" aria-hidden />
          <span className="sr-only">Quando</span>
        </dt>
        <dd>
          <span className="block font-bold text-ink">{diasPorExtenso(turma.encontros)}</span>
          <span className="text-ink-2">{resumoDosDias(turma.encontros)}</span>
        </dd>
      </div>
      {horario ? (
        <div className="flex gap-3">
          <dt className="mt-0.5 text-brand-600">
            <Clock className="size-6" aria-hidden />
            <span className="sr-only">Horário</span>
          </dt>
          <dd>
            <span className="block font-bold text-ink">Das {horario}</span>
            {periodos ? <span className="text-ink-2">{periodos}</span> : null}
          </dd>
        </div>
      ) : null}
      <div className="flex gap-3">
        <dt className="mt-0.5 text-brand-600">
          <MapPin className="size-6" aria-hidden />
          <span className="sr-only">Onde</span>
        </dt>
        <dd className="min-w-0">
          <span className="block font-bold text-ink">{turma.local}</span>
          {ondeComplemento ? <span className="text-ink-2">{ondeComplemento}</span> : null}
          {turma.mapsUrl ? (
            <a href={turma.mapsUrl} target="_blank" rel="noopener noreferrer" className="link mt-1 block w-fit">
              Ver no mapa
            </a>
          ) : null}
        </dd>
      </div>
    </dl>
  );
}

/** Uma turma da agenda da página inicial. */
export function LinhaDaAgenda({ turma }: { turma: TurmaPublica }) {
  const contagem = contagemParaInicio(turma.encontros);
  const cheia = turma.vagasRestantes <= 0;
  const acao = cheia ? "Entrar na lista de espera" : "Fazer inscrição";

  return (
    <li className="grid grid-cols-[3.75rem_minmax(0,1fr)] gap-x-3 py-8 sm:grid-cols-[5rem_minmax(0,1fr)] sm:gap-x-6 lg:grid-cols-[5rem_minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-x-10 lg:py-10">
      <DataDaTurma encontros={turma.encontros} />

      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.9375rem]">
          <SeloVagas vagas={turma.vagasRestantes} />
          {contagem ? <span className="font-semibold text-ink-3">{contagem}</span> : null}
        </p>
        <h3 className="mt-2 text-[1.5rem] sm:text-[1.75rem]">{turma.cursoNome}</h3>
        <TipoECarga tipoCurso={turma.tipoCurso} cargaHoraria={turma.cargaHoraria} />
        {turma.descricao ? <p className="mt-3 max-w-prose text-ink-2">{turma.descricao}</p> : null}
      </div>

      <div className="col-span-2 mt-6 min-w-0 sm:col-span-1 sm:col-start-2 lg:col-start-3 lg:mt-1">
        <DetalhesTurma turma={turma} />
        <Link
          href={`/inscricao/${encodeURIComponent(turma.id)}`}
          className={`btn btn-lg mt-6 w-full ${cheia ? "btn-secondary" : "btn-primary"}`}
          aria-label={`${acao}: ${turma.cursoNome}`}
        >
          {acao}
        </Link>
        {cheia ? (
          <p className="mt-2 text-center text-[0.9375rem] text-ink-3">
            Em caso de desistência, o Sindicato Rural entra em contato.
          </p>
        ) : null}
      </div>
    </li>
  );
}

/** Cabeçalho de uma turma fora da agenda (inscrição, confirmação): mesma coluna de data. */
export function CabecalhoDaTurma({
  turma,
  nivel = "h2",
  vagas,
  children,
}: {
  turma: Pick<TurmaPublica, "encontros" | "cursoNome" | "cargaHoraria"> & { tipoCurso?: CursoTipo };
  nivel?: "h1" | "h2" | "h3";
  vagas?: number;
  children?: ReactNode;
}) {
  const Titulo = nivel;
  const tamanho = nivel === "h1" ? "text-[1.875rem] sm:text-[2.5rem]" : "text-[1.5rem] sm:text-[1.75rem]";
  return (
    <div className="flex gap-4 sm:gap-6">
      <DataDaTurma encontros={turma.encontros} />
      <div className="min-w-0">
        {vagas !== undefined ? (
          <p className="text-[0.9375rem]">
            <SeloVagas vagas={vagas} />
          </p>
        ) : null}
        <Titulo className={`${vagas !== undefined ? "mt-2" : ""} ${tamanho}`}>{turma.cursoNome}</Titulo>
        <TipoECarga tipoCurso={turma.tipoCurso} cargaHoraria={turma.cargaHoraria} />
        {children}
      </div>
    </div>
  );
}
