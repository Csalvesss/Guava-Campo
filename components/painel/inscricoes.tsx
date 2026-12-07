"use client";

import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { ordenarFilaPorPrioridade, vagasRestantes } from "@/lib/business-rules";
import { formatDateTime } from "@/lib/dates";
import { periodoDasDatas } from "@/lib/format";
import { categoriaCurta, combina, contarStatus, daTurma, ordenarTurmas, tomDaInscricao } from "@/lib/painel";
import { inscricaoStatusLabels, type InscricaoStatus } from "@/lib/types";
import { AcoesDaInscricao } from "./acoes-inscricao";
import { useDados, useHoje } from "./contexto";
import { NovaInscricao } from "./nova-inscricao";
import { Abas, Pagina, Status, Vazio } from "./ui";

type Aba = "pendente" | "lista_espera" | "confirmada" | "todas";

const ROTULOS: Record<Aba, string> = {
  pendente: "Para confirmar",
  lista_espera: "Lista de espera",
  confirmada: "Confirmadas",
  todas: "Todas",
};

const POR_PAGINA = 60;

function abaDaUrl(valor: string | undefined): Aba {
  if (valor === "espera" || valor === "lista_espera") return "lista_espera";
  if (valor === "confirmadas" || valor === "confirmada") return "confirmada";
  if (valor === "todas") return "todas";
  return "pendente";
}

export function ListaDeInscricoes({ abaInicial }: { abaInicial?: string }) {
  const dados = useDados();
  const hoje = useHoje();
  const [aba, setAba] = useState<Aba>(() => abaDaUrl(abaInicial));
  const [busca, setBusca] = useState("");
  const [turmaId, setTurmaId] = useState("");
  const [limite, setLimite] = useState(POR_PAGINA);
  const [nova, setNova] = useState(false);

  const turmasPorId = useMemo(() => new Map(dados.turmas.map((t) => [t.id, t])), [dados.turmas]);
  const vagasPorTurma = useMemo(
    () => new Map(dados.turmas.map((t) => [t.id, vagasRestantes(t, daTurma(t.id, dados.inscricoes))])),
    [dados.turmas, dados.inscricoes],
  );
  const turmasComInscricao = useMemo(() => {
    const ids = new Set(dados.inscricoes.map((i) => i.turmaId));
    return ordenarTurmas(dados.turmas.filter((t) => ids.has(t.id)), hoje);
  }, [dados.turmas, dados.inscricoes, hoje]);

  const daTurmaEscolhida = useMemo(
    () => (turmaId ? dados.inscricoes.filter((i) => i.turmaId === turmaId) : dados.inscricoes),
    [dados.inscricoes, turmaId],
  );
  const contagem = contarStatus(daTurmaEscolhida);

  const filtradas = useMemo(() => {
    const lista = daTurmaEscolhida.filter(
      (i) =>
        (aba === "todas" || i.status === aba) &&
        combina(busca, i.alunoNome, i.cpfSnapshot, i.telefoneSnapshot, turmasPorId.get(i.turmaId)?.cursoNome),
    );
    return aba === "pendente" || aba === "lista_espera"
      ? ordenarFilaPorPrioridade(lista)
      : [...lista].sort((a, b) => b.dataInscricao.localeCompare(a.dataInscricao));
  }, [daTurmaEscolhida, aba, busca, turmasPorId]);

  const abas = (Object.keys(ROTULOS) as Aba[]).map((id) => ({
    id,
    rotulo: ROTULOS[id],
    contagem: id === "todas" ? daTurmaEscolhida.length : contagem[id as InscricaoStatus],
  }));

  return (
    <Pagina
      titulo="Inscrições"
      descricao="Confirmação de vagas, gestão da lista de espera e comunicação com os alunos pelo WhatsApp."
      acoes={
        <button type="button" onClick={() => setNova(true)} className="btn btn-primary">
          <Plus className="size-5" aria-hidden />
          Nova inscrição
        </button>
      }
    >
      <Abas
        abas={abas}
        ativa={aba}
        aoMudar={(a) => {
          setAba(a);
          setLimite(POR_PAGINA);
        }}
        rotulo="Situação das inscrições"
      />

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:max-w-3xl">
        <label className="relative block">
          <span className="sr-only">Buscar por nome, CPF ou telefone</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-3" aria-hidden />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nome, CPF ou telefone"
            className="input input-sm pl-11"
          />
        </label>
        <label className="block">
          <span className="sr-only">Filtrar por turma</span>
          <select value={turmaId} onChange={(e) => setTurmaId(e.target.value)} className="input input-sm">
            <option value="">Todas as turmas</option>
            {turmasComInscricao.map((t) => (
              <option key={t.id} value={t.id}>
                {t.cursoNome} · {periodoDasDatas(t.encontros)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {filtradas.length === 0 ? (
        <div className="mt-6">
          <Vazio
            titulo={busca ? "Nenhum resultado encontrado" : aba === "pendente" ? "Nenhuma inscrição para confirmar" : `Nenhuma inscrição em “${ROTULOS[aba]}”`}
            texto={aba === "pendente" && !busca ? "As novas inscrições realizadas pelo site são listadas aqui." : undefined}
          />
        </div>
      ) : (
        <>
          {aba === "pendente" || aba === "lista_espera" ? (
            <p className="hint mt-5">Ordem de prioridade: produtor, familiar e trabalhador; em seguida, por data de inscrição.</p>
          ) : null}
          <ul className="card mt-3 divide-y divide-line overflow-hidden">
            {filtradas.slice(0, limite).map((i) => {
              const turma = turmasPorId.get(i.turmaId);
              return (
                <li key={i.id} className="flex flex-col gap-3 p-4 sm:px-6 lg:flex-row lg:items-center lg:gap-6">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
                      <p className="font-bold text-ink">{i.alunoNome}</p>
                      {aba === "todas" ? <Status tom={tomDaInscricao[i.status]}>{inscricaoStatusLabels[i.status]}</Status> : null}
                    </div>
                    <p className="text-[0.9375rem] text-ink-3">
                      {categoriaCurta[i.categoriaSnapshot]} · {i.telefoneSnapshot}
                    </p>
                    {turma ? (
                      <p className="text-[0.9375rem]">
                        <Link href={`/sindicato/turmas/${encodeURIComponent(turma.id)}`} className="font-semibold text-brand-700 hover:underline">
                          {turma.cursoNome}
                        </Link>
                        <span className="text-ink-3"> · {periodoDasDatas(turma.encontros)}</span>
                      </p>
                    ) : null}
                    <p className="text-sm text-ink-3">
                      {i.origem === "site" ? "Pelo site" : "Pela equipe"}, {formatDateTime(i.dataInscricao)}
                    </p>
                  </div>
                  <AcoesDaInscricao inscricao={i} turma={turma} vagas={vagasPorTurma.get(i.turmaId) ?? 0} />
                </li>
              );
            })}
          </ul>
          {filtradas.length > limite ? (
            <div className="mt-4 text-center">
              <button type="button" onClick={() => setLimite((n) => n + POR_PAGINA)} className="btn btn-secondary">
                Mostrar mais {Math.min(POR_PAGINA, filtradas.length - limite)}
              </button>
            </div>
          ) : null}
        </>
      )}

      <NovaInscricao aberta={nova} aoFechar={() => setNova(false)} />
    </Pagina>
  );
}
