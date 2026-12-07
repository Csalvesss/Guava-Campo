"use client";

import { Check, X } from "lucide-react";
import { useMemo, useState } from "react";
import { contarPeriodos, FREQUENCIA_MINIMA, ultimoDia } from "@/lib/business-rules";
import type { InscricaoPatch } from "@/lib/api-types";
import { diaLocal, diaParaBr, formatWeekdayLong } from "@/lib/dates";
import { horarioLegivel } from "@/lib/format";
import { diasDeAula, diasLancados, participantes, type DiaDeAula, type Tom } from "@/lib/painel";
import type { Inscricao, Presenca, Turma } from "@/lib/types";
import { useAtualizarInscricao } from "../acoes-inscricao";
import { useHoje } from "../contexto";
import { BotaoCarregando, Mensagem, MensagemDeFalha, Status, Vazio, useAcao } from "../ui";

/** [1º período, 2º período] */
type Marcacao = [boolean, boolean];
/** dia (AAAA-MM-DD) -> id da inscrição -> marcação ainda não salva */
type Rascunho = Record<string, Record<string, Marcacao>>;

const maiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

/** "2 de 6 períodos": a conta do SICP, sem parecer que 33% é a presença só dos dias que já passaram. */
function periodosDoAluno(turma: Turma, inscricao: Inscricao): string {
  const { presentes, total } = contarPeriodos(turma, inscricao.presencas);
  return `${presentes} de ${total} ${total === 1 ? "período" : "períodos"}`;
}

function salva(inscricao: Inscricao, dia: string): Marcacao | null {
  const p = inscricao.presencas.find((x) => x.encontroData === dia);
  return p ? [p.primeiroPeriodo, p.segundoPeriodo] : null;
}

function iguais(a: Presenca[], b: Presenca[]): boolean {
  const chave = (lista: Presenca[]) =>
    [...lista]
      .sort((x, y) => x.encontroData.localeCompare(y.encontroData))
      .map((p) => `${p.encontroData}:${Number(p.primeiroPeriodo)}${Number(p.segundoPeriodo)}`)
      .join("|");
  return chave(a) === chave(b);
}

/** Abre no primeiro dia que já passou e está sem presença; senão, no último dia que já passou. */
function diaInicial(dias: DiaDeAula[], lancados: Set<string>, hoje: string): string | null {
  if (dias.length === 0) return null;
  const passados = dias.filter((d) => d.dia <= hoje);
  return (passados.find((d) => !lancados.has(d.dia)) ?? passados[passados.length - 1] ?? dias[0]).dia;
}

type EstadoDoDia = "nao-salvo" | "lancado" | "futuro" | "falta";

const textoDoEstado: Record<EstadoDoDia, string> = {
  "nao-salvo": "Não salvo",
  lancado: "Lançado",
  futuro: "Ainda não",
  falta: "Falta lançar",
};

const corDoEstado: Record<EstadoDoDia, string> = {
  "nao-salvo": "text-accent-700",
  lancado: "text-brand-700",
  futuro: "text-ink-3",
  falta: "text-red-700",
};

export function AbaPresenca({ turma, inscricoes }: { turma: Turma; inscricoes: Inscricao[] }) {
  const hoje = useHoje();
  const hojeDia = diaLocal(hoje);
  const dias = useMemo(() => diasDeAula(turma), [turma]);
  const lista = useMemo(() => participantes(inscricoes), [inscricoes]);
  const lancados = useMemo(() => diasLancados(lista), [lista]);
  const [diaEscolhido, setDiaEscolhido] = useState(() => diaInicial(dias, lancados, hojeDia));
  const [rascunho, setRascunho] = useState<Rascunho>({});
  const [salvou, setSalvou] = useState(false);
  const { executar, pendente, falha } = useAcao();
  const atualizar = useAtualizarInscricao();

  if (lista.length === 0) {
    return <Vazio titulo="Ninguém confirmado ainda" texto="A lista de presença aparece quando houver inscrições confirmadas." />;
  }
  if (dias.length === 0) {
    return <Vazio titulo="A turma ainda não tem dias de aula" texto="Coloque as datas em “Editar turma”." />;
  }

  const dia = dias.find((d) => d.dia === diaEscolhido) ?? dias[0];
  const futuro = dia.dia > hojeDia;
  const diaComMarcacao = lancados.has(dia.dia) || Boolean(rascunho[dia.dia]);
  const diasAlterados = Object.keys(rascunho).sort();
  const valor = (i: Inscricao): Marcacao => rascunho[dia.dia]?.[i.id] ?? salva(i, dia.dia) ?? [false, false];

  function marcar(i: Inscricao, periodo: 0 | 1, ligado: boolean) {
    setSalvou(false);
    setRascunho((r) => {
      const atual = r[dia.dia]?.[i.id] ?? salva(i, dia.dia) ?? [false, false];
      const nova: Marcacao = periodo === 0 ? [ligado, atual[1]] : [atual[0], ligado];
      return { ...r, [dia.dia]: { ...r[dia.dia], [i.id]: nova } };
    });
  }

  function todosPresentes() {
    setSalvou(false);
    setRascunho((r) => ({
      ...r,
      [dia.dia]: Object.fromEntries(lista.map((i): [string, Marcacao] => [i.id, [true, dia.periodos === 2]])),
    }));
  }

  async function salvar() {
    const diasDaTurma = new Set(dias.map((d) => d.dia));
    const ok = await executar(async () => {
      const mudancas = lista
        .map((i) => {
          let presencas = i.presencas.filter((p) => diasDaTurma.has(p.encontroData));
          for (const d of diasAlterados) {
            const m = rascunho[d]?.[i.id] ?? salva(i, d) ?? [false, false];
            presencas = [
              ...presencas.filter((p) => p.encontroData !== d),
              { encontroData: d, primeiroPeriodo: m[0], segundoPeriodo: m[1] },
            ];
          }
          return { i, presencas };
        })
        .filter(({ i, presencas }) => !iguais(i.presencas, presencas));
      const falhas = await Promise.all(mudancas.map(({ i, presencas }) => atualizar(i.id, { presencas })));
      return falhas.find((f) => f !== null) ?? null;
    });
    if (ok) {
      setRascunho({});
      setSalvou(true);
    }
  }

  const horarios = [
    dia.encontro.horarioManha ? `Manhã ${horarioLegivel(dia.encontro.horarioManha)}` : null,
    dia.encontro.horarioTarde ? `Tarde ${horarioLegivel(dia.encontro.horarioTarde)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div>
      <p className="max-w-3xl text-ink-2">
        Marque quem veio em cada período, como no quadro de frequência do SICP. Para o certificado, o aluno precisa de{" "}
        {FREQUENCIA_MINIMA}% de presença.
      </p>

      <div role="group" aria-label="Dia de aula" className="-mx-4 mt-5 flex gap-2.5 overflow-x-auto px-4 pt-1 pb-3 sm:mx-0 sm:px-0">
        {dias.map((d, n) => {
          const escolhido = d.dia === dia.dia;
          const estado: EstadoDoDia = rascunho[d.dia]
            ? "nao-salvo"
            : lancados.has(d.dia)
              ? "lancado"
              : d.dia > hojeDia
                ? "futuro"
                : "falta";
          return (
            <button
              key={d.dia}
              type="button"
              aria-pressed={escolhido}
              onClick={() => setDiaEscolhido(d.dia)}
              className={`flex min-w-[6.25rem] shrink-0 flex-col items-center rounded-2xl px-3 py-2.5 transition-colors ${
                escolhido ? "bg-brand-700 text-white" : "bg-white text-ink shadow-[var(--shadow-card)] hover:bg-brand-50"
              }`}
            >
              <span className={`text-xs font-bold uppercase ${escolhido ? "text-brand-100" : "text-ink-3"}`}>Dia {n + 1}</span>
              <span className="font-display text-xl leading-tight font-semibold">{diaParaBr(d.dia).slice(0, 5)}</span>
              <span className={`text-xs font-bold ${escolhido ? "text-accent-300" : corDoEstado[estado]}`}>{textoDoEstado[estado]}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="text-xl">
            {maiuscula(formatWeekdayLong(dia.encontro.data))}, {diaParaBr(dia.dia)}
          </h3>
          {horarios ? <p className="text-[0.9375rem] text-ink-3">{horarios}</p> : null}
        </div>
        <button type="button" onClick={todosPresentes} disabled={futuro || pendente} className="btn btn-secondary btn-sm self-start sm:self-auto">
          <Check className="size-4" strokeWidth={3} aria-hidden />
          Todos presentes
        </button>
      </div>

      {futuro ? (
        <Mensagem tom="aviso" className="mt-4">
          Este dia ainda não chegou. A presença é lançada a partir do dia da aula.
        </Mensagem>
      ) : null}

      <ul className="card mt-4 divide-y divide-line overflow-hidden">
        {lista.map((i) => {
          const v = valor(i);
          return (
            <li key={i.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="min-w-0">
                <p className="font-bold text-ink">{i.alunoNome}</p>
                <p className="text-sm text-ink-3 tabular-nums">
                  {i.evadido ? "Evadido ou desligado" : `Veio em ${periodosDoAluno(turma, i)}`}
                </p>
              </div>
              <div className="flex gap-2">
                <Periodo
                  rotulo={dia.encontro.horarioManha ? "Manhã" : "Tarde"}
                  ligado={v[0]}
                  marcado={diaComMarcacao}
                  desabilitado={futuro || pendente}
                  aoMudar={(x) => marcar(i, 0, x)}
                />
                {dia.periodos === 2 ? (
                  <Periodo
                    rotulo="Tarde"
                    ligado={v[1]}
                    marcado={diaComMarcacao}
                    desabilitado={futuro || pendente}
                    aoMudar={(x) => marcar(i, 1, x)}
                  />
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      {diasAlterados.length > 0 ? (
        <div className="sticky bottom-20 z-20 mt-4 flex flex-col gap-3 rounded-2xl bg-brand-950 p-4 text-white shadow-[var(--shadow-pop)] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:bottom-4">
          <p className="font-semibold">
            {diasAlterados.length === 1
              ? `Presença de ${diaParaBr(diasAlterados[0]).slice(0, 5)} ainda não salva`
              : `Presença de ${diasAlterados.length} dias ainda não salva`}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setRascunho({})} disabled={pendente} className="btn btn-sm text-white hover:bg-white/10">
              Desfazer
            </button>
            <BotaoCarregando pendente={pendente} onClick={() => void salvar()} className="btn btn-accent btn-sm">
              Salvar presença
            </BotaoCarregando>
          </div>
        </div>
      ) : null}
      <MensagemDeFalha falha={falha} className="mt-4" />
      {salvou ? (
        <Mensagem tom="ok" className="mt-4">
          Presença salva.
        </Mensagem>
      ) : null}

      <Aprovacao turma={turma} lista={lista} hojeDia={hojeDia} />
    </div>
  );
}

function Periodo({
  rotulo,
  ligado,
  marcado,
  desabilitado,
  aoMudar,
}: {
  rotulo: string;
  ligado: boolean;
  /** O dia já tem presença lançada: desligado quer dizer "faltou". */
  marcado: boolean;
  desabilitado: boolean;
  aoMudar: (ligado: boolean) => void;
}) {
  const estilo = ligado
    ? "bg-brand-600 text-white hover:bg-brand-700"
    : marcado
      ? "bg-red-50 text-red-700 hover:bg-red-100"
      : "bg-canvas text-ink-2 hover:bg-brand-50";
  return (
    <button
      type="button"
      aria-pressed={ligado}
      disabled={desabilitado}
      onClick={() => aoMudar(!ligado)}
      className={`inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:w-32 sm:flex-none ${estilo}`}
    >
      {ligado ? <Check className="size-5" strokeWidth={3} aria-hidden /> : marcado ? <X className="size-5" aria-hidden /> : null}
      {rotulo}
      <span className="sr-only">{ligado ? " (presente)" : marcado ? " (faltou)" : " (sem marcação)"}</span>
    </button>
  );
}

function Aprovacao({ turma, lista, hojeDia }: { turma: Turma; lista: Inscricao[]; hojeDia: string }) {
  const terminou = (ultimoDia(turma) ?? "9999") < hojeDia;
  return (
    <section className="mt-12" aria-labelledby="aprovacao">
      <h3 id="aprovacao" className="text-xl">
        Aprovação
      </h3>
      <p className="hint mt-1 max-w-3xl">
        Como no quadro do SICP: aprovado precisa de {FREQUENCIA_MINIMA}% de presença e do aval do instrutor. Quem evadiu fica reprovado.
      </p>
      <ul className="card mt-3 divide-y divide-line overflow-hidden">
        {lista.map((i) => (
          <LinhaDeAprovacao key={i.id} turma={turma} inscricao={i} terminou={terminou} />
        ))}
      </ul>
    </section>
  );
}

function LinhaDeAprovacao({ turma, inscricao, terminou }: { turma: Turma; inscricao: Inscricao; terminou: boolean }) {
  const atualizar = useAtualizarInscricao();
  /** Mudança enviada e ainda sem resposta: a caixa já aparece marcada enquanto salva. */
  const [pedido, setPedido] = useState<InscricaoPatch | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const salvando = pedido !== null;
  /** Com certificado emitido, a aprovação não muda mais. */
  const travado = inscricao.certificadoEmitido;
  const aprovado = pedido?.aprovadoInstrutor ?? inscricao.aprovadoInstrutor;
  const evadido = pedido?.evadido ?? inscricao.evadido;

  async function mudar(patch: InscricaoPatch) {
    setPedido(patch);
    setErro(null);
    const falha = await atualizar(inscricao.id, patch);
    setErro(falha ? falha.mensagem : null);
    setPedido(null);
  }

  const resultado: { tom: Tom; texto: string } = inscricao.aptoCertificado
    ? { tom: "verde", texto: "Aprovado" }
    : inscricao.evadido
      ? { tom: "vermelho", texto: "Evadido" }
      : terminou
        ? { tom: "vermelho", texto: "Reprovado" }
        : { tom: "cinza", texto: "Em curso" };

  return (
    <li className="flex flex-col gap-3 p-4 sm:px-6 lg:flex-row lg:items-center lg:gap-6">
      <div className="min-w-0 flex-1">
        <p className="font-bold text-ink">{inscricao.alunoNome}</p>
        <p className="text-sm text-ink-3 tabular-nums">
          {inscricao.percentualFrequencia}% de presença · {periodosDoAluno(turma, inscricao)}
        </p>
        {erro ? <p className="field-error">{erro}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <label
          className={`inline-flex items-center gap-2 font-semibold text-ink-2 ${
            travado || evadido ? "opacity-60" : salvando ? "cursor-wait" : "cursor-pointer"
          }`}
        >
          <input
            type="checkbox"
            checked={aprovado}
            disabled={salvando || travado || evadido}
            onChange={(e) => void mudar({ aprovadoInstrutor: e.target.checked })}
            className="size-5 accent-brand-600"
          />
          Aprovado pelo instrutor
        </label>
        <label
          className={`inline-flex items-center gap-2 font-semibold text-ink-2 ${
            travado ? "opacity-60" : salvando ? "cursor-wait" : "cursor-pointer"
          }`}
        >
          <input
            type="checkbox"
            checked={evadido}
            disabled={salvando || travado}
            onChange={(e) => void mudar({ evadido: e.target.checked })}
            className="size-5 accent-red-600"
          />
          Evadiu ou foi desligado
        </label>
        <Status tom={resultado.tom} className="lg:w-28">
          {resultado.texto}
        </Status>
      </div>
    </li>
  );
}
