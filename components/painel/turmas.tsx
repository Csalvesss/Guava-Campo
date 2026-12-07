"use client";

import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { prazoPrestacao } from "@/lib/business-rules";
import { contagemParaInicio, periodoDasDatas, quantidadeDeDias } from "@/lib/format";
import {
  combina,
  daTurma,
  diasSemFrequencia,
  grupoDaTurma,
  ocupadas,
  ordenarTurmas,
  participantes,
  rotuloDaTurma,
  textoDoPrazo,
  type GrupoDeTurmas,
  type Tom,
} from "@/lib/painel";
import type { Inscricao, Turma } from "@/lib/types";
import { useDados, useHoje } from "./contexto";
import { Abas, Barra, Pagina, Status, Vazio } from "./ui";

type Aba = GrupoDeTurmas | "todas";

const ROTULOS: Record<Aba, string> = {
  proximas: "Próximas",
  andamento: "Em andamento",
  concluidas: "Concluídas",
  canceladas: "Canceladas",
  todas: "Todas",
};

/** O que fazer agora com a turma, em uma frase. */
function proximoPasso(turma: Turma, inscricoes: Inscricao[], hoje: Date): { tom: Tom; texto: string } | null {
  const grupo = grupoDaTurma(turma, hoje);
  if (grupo === "canceladas") return null;
  if (grupo === "proximas") {
    const pendentes = inscricoes.filter((i) => i.status === "pendente").length;
    if (pendentes > 0) return { tom: "amarelo", texto: `${pendentes} para confirmar` };
    const quando = contagemParaInicio(turma.encontros, hoje);
    return quando ? { tom: "cinza", texto: quando } : null;
  }
  if (grupo === "andamento") {
    const faltam = diasSemFrequencia(turma, participantes(inscricoes), hoje).length;
    return faltam > 0 ? { tom: "amarelo", texto: "Lançar presença" } : { tom: "verde", texto: "Presença em dia" };
  }
  const prazo = prazoPrestacao(turma, hoje);
  return prazo ? textoDoPrazo(prazo) : null;
}

export function ListaDeTurmas() {
  const dados = useDados();
  const hoje = useHoje();
  const [aba, setAba] = useState<Aba>("proximas");
  const [busca, setBusca] = useState("");

  const ordenadas = useMemo(() => ordenarTurmas(dados.turmas, hoje), [dados.turmas, hoje]);
  const contagem = useMemo(() => {
    const c: Record<Aba, number> = { proximas: 0, andamento: 0, concluidas: 0, canceladas: 0, todas: ordenadas.length };
    for (const t of ordenadas) c[grupoDaTurma(t, hoje)] += 1;
    return c;
  }, [ordenadas, hoje]);

  const visiveis = ordenadas.filter(
    (t) =>
      (aba === "todas" || grupoDaTurma(t, hoje) === aba) &&
      combina(busca, t.cursoNome, t.local, t.instrutorNome, t.numeroProjeto, t.eixo),
  );

  const abas = (["proximas", "andamento", "concluidas", "canceladas", "todas"] as Aba[])
    .filter((a) => a !== "canceladas" || contagem.canceladas > 0)
    .map((id) => ({ id, rotulo: ROTULOS[id], contagem: contagem[id] }));

  return (
    <Pagina
      titulo="Turmas"
      descricao="Cursos do SENAR-SP organizados pelo sindicato."
      acoes={
        <Link href="/sindicato/turmas/nova" className="btn btn-primary">
          <Plus className="size-5" aria-hidden />
          Nova turma
        </Link>
      }
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <Abas abas={abas} ativa={aba} aoMudar={setAba} rotulo="Grupos de turmas" />
        <label className="relative block lg:w-80">
          <span className="sr-only">Buscar turma</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-3" aria-hidden />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Curso, local ou nº do projeto"
            className="input input-sm pl-11"
          />
        </label>
      </div>

      {visiveis.length === 0 ? (
        <div className="mt-6">
          <Vazio
            titulo={busca ? "Nenhuma turma encontrada" : `Nenhuma turma em “${ROTULOS[aba]}”`}
            texto={busca ? "Confira o nome do curso ou tente outra palavra." : undefined}
            acao={
              aba === "proximas" && !busca ? (
                <Link href="/sindicato/turmas/nova" className="btn btn-primary">
                  <Plus className="size-5" aria-hidden />
                  Nova turma
                </Link>
              ) : undefined
            }
          />
        </div>
      ) : (
        <div className="card mt-6 overflow-hidden">
          <div className="hidden grid-cols-[minmax(0,2.4fr)_minmax(0,1.3fr)_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.15fr)] gap-x-6 px-6 pt-4 pb-3 text-sm font-semibold text-ink-3 md:grid">
            <span>Curso</span>
            <span>Datas</span>
            <span>Situação</span>
            <span>Inscritos</span>
            <span>Próximo passo</span>
          </div>
          <ul className="divide-y divide-line md:border-t md:border-line">
            {visiveis.map((t) => (
              <li key={t.id}>
                <LinhaDeTurma turma={t} inscricoes={daTurma(t.id, dados.inscricoes)} hoje={hoje} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </Pagina>
  );
}

function LinhaDeTurma({ turma, inscricoes, hoje }: { turma: Turma; inscricoes: Inscricao[]; hoje: Date }) {
  const situacao = rotuloDaTurma(turma, hoje);
  const ocupacao = ocupadas(inscricoes);
  const passo = proximoPasso(turma, inscricoes, hoje);
  const datas = periodoDasDatas(turma.encontros);
  const cheia = ocupacao >= turma.capacidade;

  return (
    <Link
      href={`/sindicato/turmas/${encodeURIComponent(turma.id)}`}
      className="block px-4 py-4 transition-colors hover:bg-brand-50/70 sm:px-6"
    >
      {/* Celular */}
      <div className="md:hidden">
        <p className="font-bold text-ink">{turma.cursoNome}</p>
        <p className="mt-0.5 text-[0.9375rem] text-ink-3">
          {datas} · {turma.local}
        </p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
          <Status tom={situacao.tom}>{situacao.texto}</Status>
          <span className="text-[0.9375rem] font-semibold text-ink-2 tabular-nums">
            {ocupacao} de {turma.capacidade} inscritos
          </span>
          {passo ? <Status tom={passo.tom}>{passo.texto}</Status> : null}
        </div>
      </div>

      {/* Computador */}
      <div className="hidden grid-cols-[minmax(0,2.4fr)_minmax(0,1.3fr)_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.15fr)] items-center gap-x-6 md:grid">
        <div className="min-w-0">
          <p className="font-bold text-ink">{turma.cursoNome}</p>
          <p className="truncate text-[0.9375rem] text-ink-3">{turma.local}</p>
        </div>
        <div className="text-[0.9375rem]">
          <p className="text-ink-2">{datas}</p>
          <p className="text-ink-3">{quantidadeDeDias(turma.encontros)}</p>
        </div>
        <div>
          <Status tom={situacao.tom}>{situacao.texto}</Status>
        </div>
        <div>
          <p className="text-[0.9375rem] font-semibold text-ink-2 tabular-nums">
            {ocupacao} de {turma.capacidade}
          </p>
          <div className="mt-1.5 max-w-28">
            <Barra valor={ocupacao} max={turma.capacidade} tom={cheia ? "amarelo" : "verde"} />
          </div>
        </div>
        <div>{passo ? <Status tom={passo.tom}>{passo.texto}</Status> : <span className="text-ink-3">–</span>}</div>
      </div>
    </Link>
  );
}
