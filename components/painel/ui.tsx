"use client";

import Link from "next/link";
import { AlertCircle, CheckCircle2, Info, Loader2, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { Falha } from "@/lib/client/equipe";
import type { Tom } from "@/lib/painel";
import { categoriaDescricoes, categoriaLabels, type CategoriaAluno } from "@/lib/types";

export type { Tom };

/* ---------------- Situação: ponto + texto, sem caixa em volta ---------------- */

const corDoTom: Record<Tom, string> = {
  verde: "text-brand-700",
  amarelo: "text-accent-700",
  vermelho: "text-red-700",
  cinza: "text-ink-3",
  azul: "text-sky-700",
};

export function Status({ tom, children, className = "" }: { tom: Tom; children: ReactNode; className?: string }) {
  return <span className={`status text-[0.9375rem] ${corDoTom[tom]} ${className}`}>{children}</span>;
}

/* ---------------- Cabeçalho de página ---------------- */

export function Pagina({
  titulo,
  descricao,
  acoes,
  voltar,
  children,
}: {
  titulo: ReactNode;
  descricao?: ReactNode;
  acoes?: ReactNode;
  voltar?: { href: string; rotulo: string };
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-10 lg:pb-16">
      {voltar ? (
        <Link href={voltar.href} className="link mb-3 inline-block text-[0.9375rem]">
          {voltar.rotulo}
        </Link>
      ) : null}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[1.75rem] sm:text-[2.125rem]">{titulo}</h1>
          {descricao ? <div className="mt-1 text-ink-2">{descricao}</div> : null}
        </div>
        {acoes ? <div className="flex shrink-0 flex-wrap gap-2">{acoes}</div> : null}
      </header>
      <div className="mt-6 sm:mt-8">{children}</div>
    </div>
  );
}

/* ---------------- Abas com sublinhado ---------------- */

export function Abas<T extends string>({
  abas,
  ativa,
  aoMudar,
  rotulo,
}: {
  abas: { id: T; rotulo: string; contagem?: number }[];
  ativa: T;
  aoMudar: (id: T) => void;
  rotulo: string;
}) {
  const lista = useRef<HTMLDivElement>(null);
  // No celular as abas rolam para o lado: a aba aberta não pode ficar escondida.
  useEffect(() => {
    const caixa = lista.current;
    const aba = caixa?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!caixa || !aba) return;
    const c = caixa.getBoundingClientRect();
    const a = aba.getBoundingClientRect();
    if (a.left < c.left) caixa.scrollLeft += a.left - c.left - 16;
    else if (a.right > c.right) caixa.scrollLeft += a.right - c.right + 16;
  }, [ativa]);

  return (
    <div
      ref={lista}
      role="tablist"
      aria-label={rotulo}
      className="-mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 sm:mx-0 sm:px-0"
    >
      {abas.map((aba) => {
        const selecionada = aba.id === ativa;
        return (
          <button
            key={aba.id}
            type="button"
            role="tab"
            aria-selected={selecionada}
            onClick={() => aoMudar(aba.id)}
            className={`-mb-px shrink-0 border-b-[3px] px-3 py-3 text-[0.9375rem] font-bold whitespace-nowrap transition-colors ${
              selecionada ? "border-brand-600 text-brand-900" : "border-transparent text-ink-3 hover:text-ink"
            }`}
          >
            {aba.rotulo}
            {aba.contagem !== undefined ? (
              <span className={`ml-1.5 tabular-nums ${selecionada ? "text-brand-700" : "text-ink-3"}`}>{aba.contagem}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* ---------------- Mensagens ---------------- */

const estiloMensagem = {
  erro: { caixa: "bg-red-50 text-red-900", Icone: AlertCircle, icone: "text-red-700" },
  aviso: { caixa: "bg-accent-50 text-accent-700", Icone: Info, icone: "text-accent-600" },
  ok: { caixa: "bg-brand-50 text-brand-900", Icone: CheckCircle2, icone: "text-brand-600" },
} as const;

export function Mensagem({
  tom,
  titulo,
  children,
  className = "",
}: {
  tom: keyof typeof estiloMensagem;
  titulo?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const { caixa, Icone, icone } = estiloMensagem[tom];
  return (
    <div role={tom === "erro" ? "alert" : "status"} className={`flex gap-3 rounded-2xl p-4 ${caixa} ${className}`}>
      <Icone className={`mt-0.5 size-5 shrink-0 ${icone}`} aria-hidden />
      <div className="min-w-0">
        {titulo ? <p className="font-bold">{titulo}</p> : null}
        {children ? <div className={titulo ? "mt-0.5" : ""}>{children}</div> : null}
      </div>
    </div>
  );
}

export function MensagemDeFalha({ falha, className }: { falha: Falha | null; className?: string }) {
  if (!falha) return null;
  return (
    <Mensagem tom="erro" titulo={falha.titulo} className={className}>
      {falha.mensagem}
    </Mensagem>
  );
}

/* ---------------- Vazio e carregando ---------------- */

export function Vazio({ titulo, texto, acao }: { titulo: string; texto?: ReactNode; acao?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <p className="font-display text-xl font-semibold text-brand-950">{titulo}</p>
      {texto ? <p className="mt-1.5 max-w-md text-ink-2">{texto}</p> : null}
      {acao ? <div className="mt-5">{acao}</div> : null}
    </div>
  );
}

export function Carregando({ texto = "Carregando…" }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-20 text-ink-3" role="status">
      <Loader2 className="size-5 animate-spin" aria-hidden />
      {texto}
    </div>
  );
}

/* ---------------- Números de resumo ---------------- */

export function Numeros({ itens }: { itens: { rotulo: string; valor: number | string; detalhe?: string; href?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[1.25rem] bg-line shadow-[var(--shadow-card)] sm:grid-cols-4">
      {itens.map((item) => {
        const conteudo = (
          <>
            <dt className="text-[0.9375rem] font-semibold text-ink-3">{item.rotulo}</dt>
            <dd className="mt-1 font-display text-[2.25rem] leading-none font-semibold text-brand-950 tabular-nums">{item.valor}</dd>
            {item.detalhe ? <dd className="mt-1.5 text-sm text-ink-3">{item.detalhe}</dd> : null}
          </>
        );
        return item.href ? (
          <Link key={item.rotulo} href={item.href} className="bg-white p-5 transition-colors hover:bg-brand-50 sm:p-6">
            {conteudo}
          </Link>
        ) : (
          <div key={item.rotulo} className="bg-white p-5 sm:p-6">
            {conteudo}
          </div>
        );
      })}
    </dl>
  );
}

export function Barra({ valor, max, tom = "verde" }: { valor: number; max: number; tom?: "verde" | "amarelo" | "vermelho" }) {
  const pct = max > 0 ? Math.min(100, Math.round((valor / max) * 100)) : 0;
  const cor = tom === "verde" ? "bg-brand-500" : tom === "amarelo" ? "bg-accent-400" : "bg-red-500";
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-line" aria-hidden>
      <div className={`h-full rounded-full ${cor}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/* ---------------- Janela (dialog nativo: foco preso e tecla Esc) ---------------- */

export function Janela({
  aberta,
  aoFechar,
  titulo,
  descricao,
  children,
  larga = false,
}: {
  aberta: boolean;
  aoFechar: () => void;
  titulo: string;
  descricao?: ReactNode;
  children: ReactNode;
  larga?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (aberta && !dialogo.open) dialogo.showModal();
    if (!aberta && dialogo.open) dialogo.close();
  }, [aberta]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={idTitulo}
      onClose={aoFechar}
      onClick={(e) => {
        if (e.target === e.currentTarget) aoFechar();
      }}
      className={`m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-[1.25rem] bg-white p-0 text-ink shadow-[var(--shadow-pop)] backdrop:bg-brand-950/45 ${
        larga ? "max-w-3xl" : "max-w-xl"
      }`}
    >
      {aberta ? (
        <div className="p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id={idTitulo} className="text-2xl">
                {titulo}
              </h2>
              {descricao ? <div className="mt-1 text-ink-2">{descricao}</div> : null}
            </div>
            <button
              type="button"
              onClick={aoFechar}
              className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-xl text-ink-3 hover:bg-canvas hover:text-ink"
              aria-label="Fechar"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <div className="mt-5">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}

/* ---------------- Campos ---------------- */

export function Campo({
  rotulo,
  dica,
  erro,
  children,
  className = "",
}: {
  rotulo: string;
  dica?: ReactNode;
  erro?: string | null;
  children: (props: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => ReactNode;
  className?: string;
}) {
  const id = useId();
  const idDica = `${id}-dica`;
  const idErro = `${id}-erro`;
  const descritores = [dica ? idDica : null, erro ? idErro : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="label text-[0.9375rem]">
        {rotulo}
      </label>
      {children({ id, "aria-describedby": descritores, "aria-invalid": erro ? true : undefined })}
      {dica && !erro ? (
        <p id={idDica} className="hint mt-1">
          {dica}
        </p>
      ) : null}
      {erro ? (
        <p id={idErro} className="field-error">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {erro}
        </p>
      ) : null}
    </div>
  );
}

export function Caixa({
  marcada,
  aoMudar,
  children,
  dica,
  desabilitada,
}: {
  marcada: boolean;
  aoMudar: (valor: boolean) => void;
  children: ReactNode;
  dica?: ReactNode;
  desabilitada?: boolean;
}) {
  return (
    <label className={`flex items-start gap-3 rounded-2xl bg-canvas p-3.5 ${desabilitada ? "opacity-60" : "cursor-pointer"}`}>
      <input
        type="checkbox"
        checked={marcada}
        disabled={desabilitada}
        onChange={(e) => aoMudar(e.target.checked)}
        className="mt-0.5 size-5 shrink-0 accent-brand-600"
      />
      <span>
        <span className="block font-semibold text-ink">{children}</span>
        {dica ? <span className="hint block">{dica}</span> : null}
      </span>
    </label>
  );
}

const CATEGORIAS: CategoriaAluno[] = ["produtor", "trabalhador", "familiar"];

/** As três categorias do SENAR em cartões grandes, fáceis de tocar, com a explicação de cada uma. */
export function EscolhaDeCategoria({
  valor,
  aoMudar,
  erro,
}: {
  valor: CategoriaAluno | "";
  aoMudar: (categoria: CategoriaAluno) => void;
  erro?: string;
}) {
  const nome = useId();
  return (
    <fieldset>
      <legend className="label text-[0.9375rem]">Categoria no SENAR</legend>
      <div className="grid gap-2.5 sm:grid-cols-3">
        {CATEGORIAS.map((c) => {
          const marcado = valor === c;
          return (
            <label
              key={c}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl p-3.5 transition-colors ${
                marcado ? "bg-brand-100" : erro ? "bg-red-50" : "bg-canvas hover:bg-brand-50"
              }`}
            >
              <input
                type="radio"
                name={nome}
                value={c}
                checked={marcado}
                onChange={() => aoMudar(c)}
                className="mt-0.5 size-5 shrink-0 accent-brand-600"
              />
              <span>
                <span className="block font-bold text-ink">{categoriaLabels[c]}</span>
                <span className="hint block text-sm">{categoriaDescricoes[c]}</span>
              </span>
            </label>
          );
        })}
      </div>
      {erro ? (
        <p className="field-error">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {erro}
        </p>
      ) : null}
    </fieldset>
  );
}

/* ---------------- Ação assíncrona com "salvando" e erro ---------------- */

export function useAcao() {
  const [pendente, setPendente] = useState(false);
  const [falha, setFalha] = useState<Falha | null>(null);
  const executar = useCallback(async (fn: () => Promise<Falha | null>) => {
    setPendente(true);
    setFalha(null);
    const resultado = await fn();
    setPendente(false);
    setFalha(resultado);
    return resultado === null;
  }, []);
  const limpar = useCallback(() => setFalha(null), []);
  return { executar, pendente, falha, limpar };
}

export function BotaoCarregando({
  pendente,
  children,
  className = "btn btn-primary",
  type = "button",
  onClick,
  disabled,
}: {
  pendente: boolean;
  children: ReactNode;
  className?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button type={type} onClick={onClick} disabled={pendente || disabled} className={className}>
      {pendente ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
}
