"use client";

import Link from "next/link";
import { FileSpreadsheet, MessageCircle, Plus, Search } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { baixarPlanilha } from "@/lib/client/planilha";
import { diaParaBr, formatFullDate } from "@/lib/dates";
import { periodoDasDatas } from "@/lib/format";
import { categoriaCurta, combina, planilhaDeAlunos, saudacaoDoSindicato, tomDaInscricao } from "@/lib/painel";
import { categoriaLabels, inscricaoStatusLabels, type Aluno, type CategoriaAluno, type Inscricao } from "@/lib/types";
import { linkWhatsapp } from "@/lib/validation";
import { CadastroDeAluno } from "./cadastro-aluno";
import { useDados } from "./contexto";
import { ImportarAlunos } from "./importar-alunos";
import { NovaInscricao } from "./nova-inscricao";
import { Abas, Janela, Pagina, Status, Vazio } from "./ui";

type Aba = "todos" | CategoriaAluno;

const ROTULOS: Record<Aba, string> = {
  todos: "Todos",
  produtor: "Produtores",
  trabalhador: "Trabalhadores",
  familiar: "Familiares",
};

const POR_PAGINA = 80;
const COLUNAS = "md:grid md:grid-cols-[minmax(0,2.2fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,0.8fr)] md:items-center md:gap-x-6";

export function ListaDeAlunos() {
  const dados = useDados();
  const [aba, setAba] = useState<Aba>("todos");
  const [busca, setBusca] = useState("");
  const [limite, setLimite] = useState(POR_PAGINA);
  const [fichaId, setFichaId] = useState<string | null>(null);
  const [cadastrando, setCadastrando] = useState(false);
  const [importando, setImportando] = useState(false);
  const [inscrevendo, setInscrevendo] = useState<Aluno | null>(null);

  const inscricoesPorAluno = useMemo(() => {
    const mapa = new Map<string, Inscricao[]>();
    for (const i of dados.inscricoes) mapa.set(i.alunoId, [...(mapa.get(i.alunoId) ?? []), i]);
    return mapa;
  }, [dados.inscricoes]);

  const ordenados = useMemo(() => [...dados.alunos].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")), [dados.alunos]);
  const contagem = useMemo(() => {
    const c: Record<Aba, number> = { todos: ordenados.length, produtor: 0, trabalhador: 0, familiar: 0 };
    for (const a of ordenados) c[a.categoria] += 1;
    return c;
  }, [ordenados]);

  const filtrados = ordenados.filter(
    (a) => (aba === "todos" || a.categoria === aba) && combina(busca, a.nome, a.cpf, a.telefone, a.municipio, a.propriedade),
  );
  const ficha = fichaId ? dados.alunos.find((a) => a.id === fichaId) : undefined;

  return (
    <Pagina
      titulo="Alunos"
      descricao="Participantes inscritos pelo site ou cadastrados pela equipe."
      acoes={
        <>
          <button type="button" onClick={() => setImportando(true)} className="btn btn-secondary">
            <FileSpreadsheet className="size-5" aria-hidden />
            Importar planilha
          </button>
          <button type="button" onClick={() => setCadastrando(true)} className="btn btn-primary">
            <Plus className="size-5" aria-hidden />
            Cadastrar aluno
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <Abas
          abas={(Object.keys(ROTULOS) as Aba[]).map((id) => ({ id, rotulo: ROTULOS[id], contagem: contagem[id] }))}
          ativa={aba}
          aoMudar={(a) => {
            setAba(a);
            setLimite(POR_PAGINA);
          }}
          rotulo="Categoria dos alunos"
        />
        <label className="relative block lg:w-80">
          <span className="sr-only">Buscar aluno</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-3" aria-hidden />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nome, CPF, telefone ou cidade"
            className="input input-sm pl-11"
          />
        </label>
      </div>

      {filtrados.length === 0 ? (
        <div className="mt-6">
          <Vazio
            titulo={busca ? "Nenhum resultado encontrado" : "Nenhum aluno cadastrado"}
            texto={busca ? "Verifique o nome ou faça a busca pelo CPF." : "Os alunos são listados após a inscrição pelo site ou o cadastro pela equipe."}
          />
        </div>
      ) : (
        <>
          <div className="card mt-6 overflow-hidden">
            <div className={`hidden px-6 pt-4 pb-3 text-sm font-semibold text-ink-3 ${COLUNAS}`}>
              <span>Nome</span>
              <span>CPF</span>
              <span>Telefone</span>
              <span>Categoria</span>
              <span>Cursos</span>
            </div>
            <ul className="divide-y divide-line md:border-t md:border-line">
              {filtrados.slice(0, limite).map((a) => {
                const doAluno = inscricoesPorAluno.get(a.id) ?? [];
                const concluidos = doAluno.filter((i) => i.status === "concluida").length;
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => setFichaId(a.id)}
                      className={`block w-full px-4 py-3.5 text-left transition-colors hover:bg-brand-50/70 sm:px-6 ${COLUNAS}`}
                    >
                      <span className="block min-w-0">
                        <span className="block font-bold text-ink">{a.nome}</span>
                        <span className="block truncate text-[0.9375rem] text-ink-3">{a.municipio}</span>
                      </span>
                      <span className="block text-[0.9375rem] text-ink-2 tabular-nums">
                        <span className="md:hidden">CPF </span>
                        {a.cpf}
                      </span>
                      <span className="block text-[0.9375rem] text-ink-2 tabular-nums">{a.telefone}</span>
                      <span className="block text-[0.9375rem] text-ink-2">{categoriaCurta[a.categoria]}</span>
                      <span className="block text-[0.9375rem] text-ink-2">
                        {doAluno.length === 0 ? (
                          <span className="text-ink-3">Nenhum</span>
                        ) : (
                          <>
                            {doAluno.length} <span className="md:hidden">{doAluno.length === 1 ? "inscrição" : "inscrições"}</span>
                            {concluidos > 0 ? <span className="text-ink-3"> · {concluidos} concluído{concluidos === 1 ? "" : "s"}</span> : null}
                          </>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => baixarPlanilha("alunos-sindicato.csv", planilhaDeAlunos(filtrados, dados.inscricoes))}
              className="btn btn-ghost btn-sm"
            >
              <FileSpreadsheet className="size-4" aria-hidden />
              Baixar esta lista ({filtrados.length})
            </button>
            {filtrados.length > limite ? (
              <button type="button" onClick={() => setLimite((n) => n + POR_PAGINA)} className="btn btn-secondary">
                Mostrar mais {Math.min(POR_PAGINA, filtrados.length - limite)}
              </button>
            ) : null}
          </div>
        </>
      )}

      <Janela aberta={Boolean(ficha)} aoFechar={() => setFichaId(null)} titulo={ficha?.nome ?? "Aluno"} larga>
        {ficha ? (
          <FichaDoAluno
            aluno={ficha}
            inscricoes={inscricoesPorAluno.get(ficha.id) ?? []}
            aoInscrever={() => {
              setFichaId(null);
              setInscrevendo(ficha);
            }}
          />
        ) : null}
      </Janela>
      <CadastroDeAluno aberta={cadastrando} aoFechar={() => setCadastrando(false)} />
      <ImportarAlunos aberta={importando} aoFechar={() => setImportando(false)} />
      <NovaInscricao aberta={Boolean(inscrevendo)} aoFechar={() => setInscrevendo(null)} alunoInicial={inscrevendo ?? undefined} />
    </Pagina>
  );
}

function Dado({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-semibold text-ink-3">{rotulo}</dt>
      <dd className="mt-0.5 text-ink">{children}</dd>
    </div>
  );
}

function FichaDoAluno({ aluno, inscricoes, aoInscrever }: { aluno: Aluno; inscricoes: Inscricao[]; aoInscrever: () => void }) {
  const dados = useDados();
  const turmasPorId = new Map(dados.turmas.map((t) => [t.id, t]));
  const ordenadas = [...inscricoes].sort((a, b) => b.dataInscricao.localeCompare(a.dataInscricao));
  const autorizacao = aluno.consentimento
    ? aluno.consentimento.versao.startsWith("equipe:")
      ? `Autorização registrada pela equipe em ${formatFullDate(aluno.consentimento.aceitoEm)}`
      : `Política de Privacidade aceita no site em ${formatFullDate(aluno.consentimento.aceitoEm)}`
    : "Sem registro";

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <a
          href={linkWhatsapp(aluno.telefone, saudacaoDoSindicato(aluno.nome))}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-zap btn-sm"
        >
          <MessageCircle className="size-4" aria-hidden />
          WhatsApp
        </a>
        <button type="button" onClick={aoInscrever} className="btn btn-secondary btn-sm">
          <Plus className="size-4" aria-hidden />
          Inscrever em uma turma
        </button>
      </div>

      <dl className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <Dado rotulo="CPF">{aluno.cpf}</Dado>
        <Dado rotulo="Nascimento">{aluno.dataNascimento ? diaParaBr(aluno.dataNascimento) : <span className="text-ink-3">Não informado</span>}</Dado>
        <Dado rotulo="Telefone">{aluno.telefone}</Dado>
        <Dado rotulo="Categoria">{categoriaLabels[aluno.categoria]}</Dado>
        <Dado rotulo="Cidade">{aluno.municipio}</Dado>
        <Dado rotulo="Propriedade">{aluno.propriedade ?? <span className="text-ink-3">Não informada</span>}</Dado>
        <Dado rotulo="Atividade">{aluno.atividadePrincipal ?? <span className="text-ink-3">Não informada</span>}</Dado>
        <Dado rotulo="Associado ao sindicato">{aluno.associado ? "Sim" : "Não"}</Dado>
        <Dado rotulo="Uso dos dados">{autorizacao}</Dado>
        <Dado rotulo="Cadastrado em">{formatFullDate(aluno.createdAt)}</Dado>
      </dl>

      <h3 className="mt-8 text-xl">Cursos</h3>
      {ordenadas.length === 0 ? (
        <p className="mt-2 text-ink-3">Nenhuma inscrição registrada.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {ordenadas.map((i) => {
            const turma = turmasPorId.get(i.turmaId);
            return (
              <li key={i.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  {turma ? (
                    <Link href={`/sindicato/turmas/${encodeURIComponent(turma.id)}`} className="font-bold text-brand-800 hover:underline">
                      {turma.cursoNome}
                    </Link>
                  ) : (
                    <p className="font-bold text-ink">Turma excluída</p>
                  )}
                  <p className="text-[0.9375rem] text-ink-3">
                    {turma ? periodoDasDatas(turma.encontros) : ""}
                    {i.percentualFrequencia > 0 ? ` · ${i.percentualFrequencia}% de presença` : ""}
                    {i.certificadoCodigoValidacao ? ` · certificado ${i.certificadoCodigoValidacao}` : ""}
                  </p>
                </div>
                <Status tom={tomDaInscricao[i.status]} className="shrink-0">
                  {inscricaoStatusLabels[i.status]}
                </Status>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
