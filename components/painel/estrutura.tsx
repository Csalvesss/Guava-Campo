"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, ClipboardList, FlaskConical, House, Users, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Brand } from "@/components/ui/brand";
import { apiEquipe } from "@/lib/client/equipe";
import { usePainel } from "./contexto";
import { BotaoCarregando, Carregando, Mensagem, MensagemDeFalha } from "./ui";

interface ItemDoMenu {
  href: string;
  rotulo: string;
  Icone: LucideIcon;
  ativo: (caminho: string) => boolean;
  contagem?: number;
}

function useMenu(): ItemDoMenu[] {
  const { dados } = usePainel();
  const paraConfirmar = dados?.inscricoes.filter((i) => i.status === "pendente").length ?? 0;
  return [
    { href: "/sindicato", rotulo: "Início", Icone: House, ativo: (c) => c === "/sindicato" },
    { href: "/sindicato/turmas", rotulo: "Turmas", Icone: CalendarDays, ativo: (c) => c.startsWith("/sindicato/turmas") },
    {
      href: "/sindicato/inscricoes",
      rotulo: "Inscrições",
      Icone: ClipboardList,
      ativo: (c) => c.startsWith("/sindicato/inscricoes"),
      contagem: paraConfirmar,
    },
    { href: "/sindicato/alunos", rotulo: "Alunos", Icone: Users, ativo: (c) => c.startsWith("/sindicato/alunos") },
  ];
}

/* ---------------- Moldura do painel ---------------- */

export function Estrutura({ children }: { children: ReactNode }) {
  const { sessao } = usePainel();

  if (sessao.fase === "verificando") return <TelaDeAcesso><Carregando texto="Conferindo o acesso…" /></TelaDeAcesso>;
  if (sessao.fase === "entrar") return <TelaDeEntrada />;
  if (sessao.fase === "sem-acesso") return <TelaSemAcesso email={sessao.email} mensagem={sessao.mensagem} />;
  if (sessao.fase === "indisponivel") return <TelaIndisponivel mensagem={sessao.mensagem} />;

  return <Moldura email={sessao.email}>{children}</Moldura>;
}

function Moldura({ email, children }: { email: string | null; children: ReactNode }) {
  const { modo, dados, falhaAoCarregar, recarregar, sair } = usePainel();
  const caminho = usePathname();
  const menu = useMenu();

  let conteudo: ReactNode = children;
  if (!dados && falhaAoCarregar) {
    conteudo = (
      <div className="mx-auto max-w-xl px-4 py-16">
        <MensagemDeFalha falha={falhaAoCarregar} />
        <button type="button" className="btn btn-secondary mt-4" onClick={() => void recarregar()}>
          Tentar novamente
        </button>
      </div>
    );
  } else if (!dados) {
    conteudo = <Carregando texto="Carregando o painel…" />;
  }

  return (
    <div className="min-h-dvh lg:pl-72 print:pl-0">
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-bold text-brand-800 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>

      {/* Computador: menu lateral */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col bg-brand-950 text-white lg:flex print:hidden">
        <div className="px-4 pt-6 pb-9">
          <Brand tom="claro" href="/sindicato" />
        </div>
        <nav aria-label="Painel" className="flex-1 px-3">
          <ul className="space-y-1">
            {menu.map((item) => {
              const ativo = item.ativo(caminho);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={ativo ? "page" : undefined}
                    className={`flex min-h-12 items-center gap-3 rounded-xl px-3.5 font-semibold transition-colors ${
                      ativo ? "bg-white/10 text-white" : "text-brand-100 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <item.Icone className={`size-5 shrink-0 ${ativo ? "text-accent-300" : "text-brand-300"}`} aria-hidden />
                    <span className="flex-1">{item.rotulo}</span>
                    {item.contagem ? (
                      <span className="font-bold text-accent-300 tabular-nums">
                        {item.contagem}
                        <span className="sr-only"> para confirmar</span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="space-y-3 px-5 pt-5 pb-6 text-[0.9375rem]">
          {modo === "producao" ? (
            <div>
              {email ? <p className="truncate text-brand-200" title={email}>{email}</p> : null}
              <button type="button" onClick={() => void sair()} className="mt-1 font-bold text-white hover:text-accent-300">
                Sair
              </button>
            </div>
          ) : null}
          <Link href="/" className="block font-semibold text-brand-200 hover:text-white">
            Ver o site público
          </Link>
        </div>
      </aside>

      {/* Celular: barra de cima */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 bg-brand-950 px-4 text-white lg:hidden print:hidden">
        <Brand tom="claro" href="/sindicato" />
        {modo === "producao" ? (
          <button type="button" onClick={() => void sair()} className="btn btn-sm text-white hover:bg-white/10">
            Sair
          </button>
        ) : null}
      </header>

      {modo === "demonstracao" ? <FaixaDeDemonstracao /> : null}

      <main id="conteudo">{conteudo}</main>

      {/* Celular: abas embaixo, como nos aplicativos */}
      <nav
        aria-label="Painel"
        className="fixed inset-x-0 bottom-0 z-30 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_var(--color-line),0_-10px_24px_-16px_rgb(6_61_34/0.35)] lg:hidden print:hidden"
      >
        <ul className="grid grid-cols-4">
          {menu.map((item) => {
            const ativo = item.ativo(caminho);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={ativo ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[0.8125rem] font-bold ${
                    ativo ? "text-brand-800" : "text-ink-3"
                  }`}
                >
                  <span className="relative">
                    <item.Icone className={`size-6 ${ativo ? "text-brand-600" : ""}`} aria-hidden />
                    {item.contagem ? (
                      <span className="absolute -top-0.5 -right-1 size-2.5 rounded-full bg-accent-400 ring-2 ring-white" aria-hidden />
                    ) : null}
                  </span>
                  {item.rotulo}
                  {item.contagem ? <span className="sr-only">({item.contagem} para confirmar)</span> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

function FaixaDeDemonstracao() {
  const { recarregar } = usePainel();
  const [pendente, setPendente] = useState(false);
  const [falhou, setFalhou] = useState(false);

  async function restaurar() {
    setPendente(true);
    const r = await apiEquipe.resetarDemonstracao();
    if (r.ok) await recarregar();
    setFalhou(!r.ok);
    setPendente(false);
  }

  return (
    <div className="bg-accent-100 text-accent-700 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2.5 text-[0.9375rem] font-semibold sm:px-6 lg:px-10">
        <span className="flex items-center gap-2">
          <FlaskConical className="size-4 shrink-0" aria-hidden />
          Ambiente de demonstração: turmas e pessoas fictícias, acesso sem login.
        </span>
        <button
          type="button"
          onClick={() => void restaurar()}
          disabled={pendente}
          className="font-bold text-brand-900 underline underline-offset-[3px] hover:text-brand-700 disabled:opacity-60"
        >
          {pendente ? "Restaurando…" : "Restaurar dados de exemplo"}
        </button>
        {falhou ? <span className="text-red-700">Não foi possível restaurar os dados. Tente novamente.</span> : null}
      </div>
    </div>
  );
}

/* ---------------- Telas de acesso ---------------- */

function TelaDeAcesso({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-7 flex justify-center">
          <Brand />
        </div>
        <div className="card p-6 sm:p-8">{children}</div>
        <p className="mt-6 text-center text-ink-3">
          Participante dos cursos? Consulte suas inscrições em{" "}
          <Link href="/minhas-inscricoes" className="link">
            Minhas inscrições
          </Link>
          .
        </p>
      </div>
    </main>
  );
}

/** Marca do Google (quatro cores), para o botão de entrar. */
function MarcaGoogle() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function TelaDeEntrada() {
  const { entrar } = usePainel();
  const [pendente, setPendente] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function aoEntrar() {
    setPendente(true);
    setErro(null);
    const falha = await entrar();
    setErro(falha);
    setPendente(false);
  }

  return (
    <TelaDeAcesso>
      <h1 className="text-[1.875rem]">Painel do sindicato</h1>
      <p className="mt-2 text-ink-2">Acesso restrito à equipe do Sindicato Rural, para a gestão de turmas, inscrições e prestação de contas.</p>
      <BotaoCarregando pendente={pendente} onClick={() => void aoEntrar()} className="btn btn-primary btn-lg mt-7 w-full">
        {pendente ? null : (
          <span className="grid size-7 place-items-center rounded-full bg-white">
            <MarcaGoogle />
          </span>
        )}
        Entrar com Google
      </BotaoCarregando>
      {erro ? (
        <Mensagem tom="erro" className="mt-4">
          {erro}
        </Mensagem>
      ) : null}
      <p className="hint mt-5">O acesso é liberado apenas para e-mails autorizados pelo Sindicato.</p>
    </TelaDeAcesso>
  );
}

function TelaSemAcesso({ email, mensagem }: { email: string | null; mensagem: string }) {
  const { sair } = usePainel();
  return (
    <TelaDeAcesso>
      <h1 className="text-[1.875rem]">Sem acesso ao painel</h1>
      {email ? (
        <p className="mt-2 text-ink-2">
          A conta <strong className="text-ink">{email}</strong> não está na lista da equipe do sindicato.
        </p>
      ) : null}
      <p className="mt-2 text-ink-2">{mensagem}</p>
      <p className="hint mt-4">
        O administrador do sistema pode liberar este e-mail na variável ADMIN_EMAILS do Netlify.
      </p>
      <button type="button" onClick={() => void sair()} className="btn btn-secondary btn-lg mt-6 w-full">
        Entrar com outra conta
      </button>
    </TelaDeAcesso>
  );
}

function TelaIndisponivel({ mensagem }: { mensagem: string }) {
  return (
    <TelaDeAcesso>
      <h1 className="text-[1.875rem]">Painel em preparação</h1>
      <p className="mt-2 text-ink-2">{mensagem}</p>
      <Link href="/" className="btn btn-secondary btn-lg mt-6 w-full">
        Ir para o site
      </Link>
    </TelaDeAcesso>
  );
}
