"use client";

import Link from "next/link";
import { Printer } from "lucide-react";
import { diaParaBr } from "@/lib/dates";
import { diasPorExtenso, horariosDaTurma } from "@/lib/format";
import { daTurma, diasDeAula, participantes } from "@/lib/painel";
import { useDados } from "../contexto";
import { Pagina, Vazio } from "../ui";

const LINHAS_EM_BRANCO = 3;
const celula = "border border-ink/50 px-2 py-1";

/** Folha de presença para os alunos assinarem: vira o PDF que o SICP pede no quadro de frequência. */
export function ListaDePresenca({ id }: { id: string }) {
  const dados = useDados();
  const turma = dados.turmas.find((t) => t.id === id);

  if (!turma) {
    return (
      <Pagina titulo="Turma não encontrada" voltar={{ href: "/sindicato/turmas", rotulo: "Todas as turmas" }}>
        <Vazio titulo="Esta turma não existe mais" />
      </Pagina>
    );
  }

  const dias = diasDeAula(turma);
  const lista = participantes(daTurma(turma.id, dados.inscricoes));
  const voltar = `/sindicato/turmas/${encodeURIComponent(turma.id)}`;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-16 print:max-w-none print:p-0">
      <style>{"@page { size: A4 landscape; margin: 10mm; }"}</style>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={voltar} className="link text-[0.9375rem]">
          Voltar para a turma
        </Link>
        <button type="button" onClick={() => window.print()} className="btn btn-primary">
          <Printer className="size-5" aria-hidden />
          Imprimir
        </button>
      </div>

      <div className="card overflow-x-auto p-5 sm:p-7 print:overflow-visible print:rounded-none print:p-0 print:shadow-none">
        <header>
          <p className="text-sm font-semibold text-ink-3">Sindicato Rural de São José dos Campos · SENAR-SP</p>
          <h1 className="mt-1 text-[1.625rem] print:text-2xl">Lista de presença · {turma.cursoNome}</h1>
          <p className="mt-1 text-[0.9375rem] text-ink-2">
            {diasPorExtenso(turma.encontros)}
            {horariosDaTurma(turma.encontros) ? ` · ${horariosDaTurma(turma.encontros)}` : ""} · {turma.local}
          </p>
          <p className="text-[0.9375rem] text-ink-2">
            Projeto nº {turma.numeroProjeto ?? "________"} · Instrutor: {turma.instrutorNome ?? "______________________"}
          </p>
        </header>

        <table className="mt-5 w-full min-w-[46rem] border-collapse text-sm">
          <thead>
            <tr>
              <th rowSpan={2} className={`${celula} w-8 text-left`}>
                Nº
              </th>
              <th rowSpan={2} className={`${celula} text-left`}>
                Nome
              </th>
              <th rowSpan={2} className={`${celula} w-32 text-left`}>
                CPF
              </th>
              {dias.map((d) => (
                <th key={d.dia} colSpan={d.periodos} className={`${celula} text-center`}>
                  {diaParaBr(d.dia).slice(0, 5)}
                </th>
              ))}
            </tr>
            <tr>
              {dias.flatMap((d) =>
                d.periodos === 2
                  ? [
                      <th key={`${d.dia}-m`} className={`${celula} text-center font-semibold`}>
                        Manhã
                      </th>,
                      <th key={`${d.dia}-t`} className={`${celula} text-center font-semibold`}>
                        Tarde
                      </th>,
                    ]
                  : [
                      <th key={`${d.dia}-u`} className={`${celula} text-center font-semibold`}>
                        {d.encontro.horarioManha ? "Manhã" : "Tarde"}
                      </th>,
                    ],
              )}
            </tr>
          </thead>
          <tbody>
            {lista.map((i, n) => (
              <tr key={i.id}>
                <td className={`${celula} h-10 tabular-nums`}>{n + 1}</td>
                <td className={celula}>{i.alunoNome}</td>
                <td className={`${celula} tabular-nums`}>{i.cpfSnapshot}</td>
                {dias.flatMap((d) =>
                  Array.from({ length: d.periodos }, (_, p) => <td key={`${d.dia}-${p}`} className={celula} />),
                )}
              </tr>
            ))}
            {Array.from({ length: LINHAS_EM_BRANCO }, (_, n) => (
              <tr key={`branco-${n}`}>
                <td className={`${celula} h-10 tabular-nums`}>{lista.length + n + 1}</td>
                <td className={celula} />
                <td className={celula} />
                {dias.flatMap((d) =>
                  Array.from({ length: d.periodos }, (_, p) => <td key={`${d.dia}-${p}`} className={celula} />),
                )}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-14 grid grid-cols-2 gap-16 text-sm text-ink-2">
          <p className="border-t border-ink/50 pt-1.5">Assinatura do instrutor</p>
          <p className="border-t border-ink/50 pt-1.5">Assinatura do coordenador do sindicato</p>
        </div>
      </div>
    </div>
  );
}
