"use client";

import Link from "next/link";
import { FileSpreadsheet, Plus, Printer } from "lucide-react";
import { useState } from "react";
import { ordenarFilaPorPrioridade, vagasRestantes } from "@/lib/business-rules";
import { baixarPlanilha } from "@/lib/client/planilha";
import { formatDateTime } from "@/lib/dates";
import { categoriaCurta, nomeDeArquivo, ordenarPorNome, planilhaDeInscritos } from "@/lib/painel";
import type { Inscricao, InscricaoStatus, Turma } from "@/lib/types";
import { AcoesDaInscricao, useAtualizarInscricao } from "../acoes-inscricao";
import { useDados } from "../contexto";
import { Vazio } from "../ui";

interface Grupo {
  status: InscricaoStatus;
  titulo: string;
  dica?: string;
  lista: Inscricao[];
}

export function AbaInscritos({ turma, inscricoes, aoInscrever }: { turma: Turma; inscricoes: Inscricao[]; aoInscrever?: () => void }) {
  const dados = useDados();
  const vagas = vagasRestantes(turma, inscricoes);
  const doStatus = (s: InscricaoStatus) => inscricoes.filter((i) => i.status === s);

  const todos: Grupo[] = [
    {
      status: "pendente",
      titulo: "Para confirmar",
      dica: "Ordem de prioridade: produtor, familiar e trabalhador; em seguida, por data de inscrição.",
      lista: ordenarFilaPorPrioridade(doStatus("pendente")),
    },
    { status: "confirmada", titulo: "Confirmados", lista: ordenarPorNome(doStatus("confirmada")) },
    {
      status: "lista_espera",
      titulo: "Lista de espera",
      dica: vagas > 0 ? `Há ${vagas} ${vagas === 1 ? "vaga disponível" : "vagas disponíveis"}: convoque os primeiros da lista.` : undefined,
      lista: ordenarFilaPorPrioridade(doStatus("lista_espera")),
    },
    { status: "concluida", titulo: "Concluíram", lista: ordenarPorNome(doStatus("concluida")) },
    { status: "reprovada", titulo: "Não aprovados", lista: ordenarPorNome(doStatus("reprovada")) },
    { status: "desistente", titulo: "Desistiram", lista: ordenarPorNome(doStatus("desistente")) },
  ];
  const grupos = todos.filter((g) => g.lista.length > 0);

  if (inscricoes.length === 0) {
    return (
      <Vazio
        titulo="Nenhum inscrito"
        texto="As inscrições realizadas pelo site são listadas aqui. Para inscrições por telefone ou na sede, use “Inscrever aluno”."
        acao={
          aoInscrever ? (
            <button type="button" onClick={aoInscrever} className="btn btn-primary">
              <Plus className="size-5" aria-hidden />
              Inscrever aluno
            </button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => baixarPlanilha(nomeDeArquivo("inscritos", turma.cursoNome), planilhaDeInscritos(turma, inscricoes, dados.alunos))}
          className="btn btn-secondary btn-sm"
        >
          <FileSpreadsheet className="size-4" aria-hidden />
          Baixar lista
        </button>
        <Link href={`/sindicato/turmas/${encodeURIComponent(turma.id)}/lista-de-presenca`} className="btn btn-secondary btn-sm">
          <Printer className="size-4" aria-hidden />
          Lista de presença para imprimir
        </Link>
      </div>

      <div className="mt-6 space-y-8">
        {grupos.map((g) => (
          <section key={g.status} aria-labelledby={`grupo-${g.status}`}>
            <h3 id={`grupo-${g.status}`} className="text-xl">
              {g.titulo} <span className="font-sans text-base font-bold text-ink-3 tabular-nums">{g.lista.length}</span>
            </h3>
            {g.dica ? <p className="hint mt-1">{g.dica}</p> : null}
            <ul className="card mt-3 divide-y divide-line overflow-hidden">
              {g.lista.map((i) => (
                <li key={i.id} className="flex flex-col gap-3 p-4 sm:px-6 lg:flex-row lg:items-center lg:gap-6">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-ink">{i.alunoNome}</p>
                    <p className="text-[0.9375rem] text-ink-3">
                      {categoriaCurta[i.categoriaSnapshot]} · {i.cpfSnapshot} · {i.telefoneSnapshot}
                    </p>
                    <p className="text-sm text-ink-3">
                      {i.origem === "site" ? "Pelo site" : "Pela equipe"}, {formatDateTime(i.dataInscricao)}
                    </p>
                    {i.status === "confirmada" || i.status === "concluida" ? <DocumentosConferidos inscricao={i} /> : null}
                  </div>
                  <AcoesDaInscricao inscricao={i} turma={turma} vagas={vagas} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** A ficha de inscrição e o documento do aluno, que vão para a pasta da prestação. */
function DocumentosConferidos({ inscricao }: { inscricao: Inscricao }) {
  const atualizar = useAtualizarInscricao();
  const [pendente, setPendente] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function mudar(valor: boolean) {
    setPendente(true);
    setErro(null);
    const falha = await atualizar(inscricao.id, { documentacaoOk: valor });
    setErro(falha ? falha.mensagem : null);
    setPendente(false);
  }

  return (
    <div className="mt-2">
      <label className={`inline-flex items-center gap-2 text-[0.9375rem] font-semibold ${pendente ? "opacity-60" : "cursor-pointer"} text-ink-2`}>
        <input
          type="checkbox"
          checked={inscricao.documentacaoOk}
          disabled={pendente}
          onChange={(e) => void mudar(e.target.checked)}
          className="size-5 accent-brand-600"
        />
        Ficha e documento conferidos
      </label>
      {erro ? <p className="field-error">{erro}</p> : null}
    </div>
  );
}
