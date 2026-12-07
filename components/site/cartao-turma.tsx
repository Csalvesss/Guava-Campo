import Link from "next/link";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import type { TurmaPublica } from "@/lib/api-types";
import {
  calendarioDoInicio,
  contagemParaInicio,
  diasDaSemanaPorExtenso,
  diasPorExtenso,
  horarioDoDia,
  horariosDaTurma,
  quantidadeDeDias,
  situacaoDasVagas,
  type TomVagas,
} from "@/lib/format";
import { cursoTipoCurto } from "@/lib/types";

const corDasVagas: Record<TomVagas, string> = {
  livre: "text-brand-700",
  poucas: "text-accent-700",
  cheia: "text-ink-3",
};

/** Bloco de calendário com o primeiro dia do curso. */
export function CalendarioInicio({ turma, tamanho = "md" }: { turma: Pick<TurmaPublica, "encontros">; tamanho?: "md" | "lg" }) {
  const cal = calendarioDoInicio(turma.encontros);
  if (!cal) return null;
  return (
    <div
      className={`flex shrink-0 flex-col items-center justify-center self-start rounded-2xl bg-brand-600 text-white ${
        tamanho === "lg" ? "w-[5rem] py-3" : "w-[4.25rem] py-2"
      }`}
      aria-hidden
    >
      <span className="text-xs font-bold tracking-wide text-brand-100 uppercase">{cal.mes}</span>
      <span className={`font-display font-semibold leading-none ${tamanho === "lg" ? "text-[2.375rem]" : "text-[2rem]"}`}>{cal.dia}</span>
      <span className="mt-1 text-xs font-semibold text-brand-100">{cal.semana}</span>
    </div>
  );
}

type DadosDetalhes = Pick<TurmaPublica, "encontros" | "local" | "endereco" | "mapsUrl"> & { municipio?: string };

/** Data, horário e local da turma, em linguagem simples. */
export function DetalhesTurma({ turma }: { turma: DadosDetalhes }) {
  const semana = diasDaSemanaPorExtenso(turma.encontros);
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
          <span className="text-ink-2">
            {semana ? `${semana} · ` : ""}
            {quantidadeDeDias(turma.encontros)} de aula
          </span>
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
          <span className="text-ink-2">{ondeComplemento}</span>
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

/** Vagas em texto colorido, com um ponto: sem caixa em volta. */
export function SeloVagas({ vagas }: { vagas: number }) {
  const s = situacaoDasVagas(vagas);
  return <span className={`status ${corDasVagas[s.tom]}`}>{s.texto}</span>;
}

export function CartaoTurma({ turma }: { turma: TurmaPublica }) {
  const contagem = contagemParaInicio(turma.encontros);
  const cheia = turma.vagasRestantes <= 0;
  const acao = cheia ? "Entrar na lista de espera" : "Fazer inscrição";

  return (
    <article className="card flex flex-col">
      <div className="flex gap-4 p-5 sm:p-6">
        <CalendarioInicio turma={turma} />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9375rem]">
            <SeloVagas vagas={turma.vagasRestantes} />
            {contagem ? <span className="font-semibold text-ink-3">{contagem}</span> : null}
          </p>
          <h3 className="mt-2 text-[1.375rem] sm:text-2xl">{turma.cursoNome}</h3>
          <p className="mt-1 text-[0.9375rem] font-semibold text-ink-3">
            {cursoTipoCurto[turma.tipoCurso]} · {turma.cargaHoraria} horas
          </p>
        </div>
      </div>

      {turma.descricao ? <p className="mx-5 -mt-1 mb-4 line-clamp-3 text-ink-2 sm:mx-6">{turma.descricao}</p> : null}

      <div className="mx-5 border-t border-line pt-5 sm:mx-6">
        <DetalhesTurma turma={turma} />
      </div>

      <div className="mt-auto p-5 pt-6 sm:p-6">
        <Link
          href={`/inscricao/${encodeURIComponent(turma.id)}`}
          className={`btn btn-lg w-full ${cheia ? "btn-secondary" : "btn-primary"}`}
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
    </article>
  );
}
