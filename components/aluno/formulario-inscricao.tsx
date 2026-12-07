"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  ListOrdered,
  Loader2,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import { CalendarioInicio, DetalhesTurma, SeloVagas } from "@/components/site/cartao-turma";
import type { TurmaPublica } from "@/lib/api-types";
import { enviarInscricao, guardarAcessoNoAparelho, type InscricaoFeita } from "@/lib/client/aluno";
import { diasPorExtenso, horarioDoDia } from "@/lib/format";
import { linkWhatsappSindicato } from "@/lib/site-content";
import { categoriaDescricoes, categoriaLabels, type CategoriaAluno } from "@/lib/types";
import {
  cpfValido,
  formatarCpf,
  mascaraData,
  mascaraTelefone,
  normalizarNome,
  normalizarTelefone,
  parseDataNascimento,
  somenteDigitos,
} from "@/lib/validation";

type Campo = "nome" | "cpf" | "dataNascimento" | "telefone" | "categoria" | "municipio" | "aceitePrivacidade";
const ORDEM: Campo[] = ["nome", "cpf", "dataNascimento", "telefone", "categoria", "municipio", "aceitePrivacidade"];
const CATEGORIAS: CategoriaAluno[] = ["produtor", "trabalhador", "familiar"];

interface Valores {
  nome: string;
  cpf: string;
  dataNascimento: string;
  telefone: string;
  categoria: CategoriaAluno | "";
  municipio: string;
  aceitePrivacidade: boolean;
  /** Campo escondido contra robôs. */
  site: string;
}

function erroDoCampo(campo: Campo, v: Valores): string | null {
  switch (campo) {
    case "nome":
      if (normalizarNome(v.nome)) return null;
      return v.nome.trim() ? "Escreva o nome completo, com sobrenome." : "Escreva seu nome completo.";
    case "cpf": {
      const d = somenteDigitos(v.cpf);
      if (!d) return "Escreva seu CPF.";
      if (d.length < 11) return "O CPF tem 11 números.";
      return cpfValido(d) ? null : "Este CPF não existe. Confira os números.";
    }
    case "dataNascimento":
      if (!v.dataNascimento) return "Escreva sua data de nascimento.";
      if (!/^\d{2}\/\d{2}\/\d{4}$/.test(v.dataNascimento)) return "Escreva assim: 15/03/1980.";
      return parseDataNascimento(v.dataNascimento) ? null : "Confira a data de nascimento.";
    case "telefone":
      if (!somenteDigitos(v.telefone)) return "Escreva seu WhatsApp com DDD.";
      return normalizarTelefone(v.telefone) ? null : "Confira o número. Exemplo: (12) 99999-9999.";
    case "categoria":
      return v.categoria ? null : "Escolha uma das opções.";
    case "municipio":
      return v.municipio.trim().length >= 2 ? null : "Escreva a cidade onde você mora.";
    case "aceitePrivacidade":
      return v.aceitePrivacidade ? null : "Para continuar, marque que você concorda.";
  }
}

export function FormularioInscricao({ turma, cidades }: { turma: TurmaPublica; cidades: string[] }) {
  const uid = useId();
  const [valores, setValores] = useState<Valores>({
    nome: "",
    cpf: "",
    dataNascimento: "",
    telefone: "",
    categoria: "",
    municipio: "São José dos Campos",
    aceitePrivacidade: false,
    site: "",
  });
  const [tocados, setTocados] = useState<Partial<Record<Campo, boolean>>>({});
  const [errosServidor, setErrosServidor] = useState<Partial<Record<Campo, string>>>({});
  const [tentouEnviar, setTentouEnviar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState<{ titulo: string; mensagem: string; status: number } | null>(null);
  const [feita, setFeita] = useState<InscricaoFeita | null>(null);
  const elementos = useRef<Partial<Record<Campo, HTMLElement | null>>>({});

  const cheia = turma.vagasRestantes <= 0;
  const zap = linkWhatsappSindicato(`Olá! Quero ajuda para me inscrever no curso "${turma.cursoNome}".`);

  if (feita) return <Confirmacao feita={feita} />;

  function mudar<K extends keyof Valores>(campo: K, valor: Valores[K]) {
    setValores((v) => ({ ...v, [campo]: valor }));
    if (errosServidor[campo as Campo]) {
      setErrosServidor((atual) => {
        const novo = { ...atual };
        delete novo[campo as Campo];
        return novo;
      });
    }
  }

  function tocar(campo: Campo) {
    setTocados((t) => (t[campo] ? t : { ...t, [campo]: true }));
  }

  function erro(campo: Campo): string | null {
    if (errosServidor[campo]) return errosServidor[campo] ?? null;
    return tocados[campo] || tentouEnviar ? erroDoCampo(campo, valores) : null;
  }

  function focar(campo: Campo) {
    const el = elementos.current[campo];
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    el.focus({ preventScroll: true });
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (enviando) return;
    setTentouEnviar(true);
    setFalha(null);

    const primeiroErro = ORDEM.find((c) => erroDoCampo(c, valores));
    if (primeiroErro) {
      focar(primeiroErro);
      return;
    }

    setEnviando(true);
    const r = await enviarInscricao({
      turmaId: turma.id,
      nome: valores.nome,
      cpf: valores.cpf,
      dataNascimento: valores.dataNascimento,
      telefone: valores.telefone,
      categoria: valores.categoria as CategoriaAluno,
      municipio: valores.municipio,
      aceitePrivacidade: valores.aceitePrivacidade,
      site: valores.site,
    });
    setEnviando(false);

    if (r.ok) {
      guardarAcessoNoAparelho(r.dados.token);
      setFeita(r.dados);
      window.scrollTo({ top: 0 });
      return;
    }

    if (r.erros?.length) {
      const mapa: Partial<Record<Campo, string>> = {};
      for (const e of r.erros) {
        const campo = e.campo as Campo;
        if (ORDEM.includes(campo) && !mapa[campo]) mapa[campo] = e.mensagem;
      }
      setErrosServidor(mapa);
      const primeiro = ORDEM.find((c) => mapa[c]);
      if (primeiro) {
        focar(primeiro);
        return;
      }
    }
    setFalha({ titulo: r.titulo, mensagem: r.mensagem, status: r.status });
  }

  const ids = (campo: Campo) => ({ dica: `${uid}-${campo}-dica`, erro: `${uid}-${campo}-erro` });
  const descricao = (campo: Campo, temDica = false) =>
    [temDica ? ids(campo).dica : null, erro(campo) ? ids(campo).erro : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_23rem] lg:items-start lg:gap-10">
      <aside className="hidden lg:sticky lg:top-24 lg:order-2 lg:block" aria-label="Curso escolhido">
        <ResumoTurma turma={turma} />
      </aside>

      <form onSubmit={enviar} noValidate className="card p-5 sm:p-8 lg:order-1">
        <h1 className="text-[1.75rem] sm:text-[2rem]">{cheia ? "Entrar na lista de espera" : "Faça sua inscrição"}</h1>
        <p className="mt-1 text-lg text-ink-2 sm:mt-2">
          {cheia
            ? "A turma está cheia. Se abrir vaga, o sindicato chama você pelo WhatsApp."
            : "Leva 2 minutos. Não precisa de senha."}
        </p>
        <ResumoCompacto turma={turma} />

        {tentouEnviar && ORDEM.some((c) => erro(c)) ? (
          <p role="alert" className="mt-6 flex gap-3 rounded-2xl bg-red-50 p-4 font-semibold text-red-800">
            <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
            Confira os campos marcados em vermelho.
          </p>
        ) : null}

        <div className="mt-7 grid gap-6">
          <Campo id={`${uid}-nome`} rotulo="Nome completo" erro={erro("nome")} idErro={ids("nome").erro}>
            <input
              ref={(el) => {
                elementos.current.nome = el;
              }}
              id={`${uid}-nome`}
              className="input"
              value={valores.nome}
              onChange={(e) => mudar("nome", e.target.value)}
              onBlur={() => tocar("nome")}
              autoComplete="name"
              autoCapitalize="words"
              enterKeyHint="next"
              maxLength={120}
              aria-invalid={Boolean(erro("nome"))}
              aria-describedby={descricao("nome")}
            />
          </Campo>

          <div className="grid gap-6 sm:grid-cols-2">
            <Campo id={`${uid}-cpf`} rotulo="CPF" erro={erro("cpf")} idErro={ids("cpf").erro}>
              <input
                ref={(el) => {
                  elementos.current.cpf = el;
                }}
                id={`${uid}-cpf`}
                className="input"
                value={valores.cpf}
                onChange={(e) => mudar("cpf", formatarCpf(e.target.value))}
                onBlur={() => tocar("cpf")}
                inputMode="numeric"
                autoComplete="off"
                enterKeyHint="next"
                placeholder="000.000.000-00"
                aria-invalid={Boolean(erro("cpf"))}
                aria-describedby={descricao("cpf")}
              />
            </Campo>

            <Campo
              id={`${uid}-nasc`}
              rotulo="Data de nascimento"
              erro={erro("dataNascimento")}
              idErro={ids("dataNascimento").erro}
            >
              <input
                ref={(el) => {
                  elementos.current.dataNascimento = el;
                }}
                id={`${uid}-nasc`}
                className="input"
                value={valores.dataNascimento}
                onChange={(e) => mudar("dataNascimento", mascaraData(e.target.value))}
                onBlur={() => tocar("dataNascimento")}
                inputMode="numeric"
                autoComplete="bday"
                enterKeyHint="next"
                placeholder="dd/mm/aaaa"
                aria-invalid={Boolean(erro("dataNascimento"))}
                aria-describedby={descricao("dataNascimento")}
              />
            </Campo>
          </div>

          <Campo
            id={`${uid}-tel`}
            rotulo="WhatsApp"
            dica="O sindicato vai confirmar sua vaga por este número."
            idDica={ids("telefone").dica}
            erro={erro("telefone")}
            idErro={ids("telefone").erro}
          >
            <input
              ref={(el) => {
                elementos.current.telefone = el;
              }}
              id={`${uid}-tel`}
              className="input"
              type="tel"
              value={valores.telefone}
              onChange={(e) => mudar("telefone", mascaraTelefone(e.target.value))}
              onBlur={() => tocar("telefone")}
              inputMode="tel"
              autoComplete="tel-national"
              enterKeyHint="next"
              placeholder="(12) 99999-9999"
              aria-invalid={Boolean(erro("telefone"))}
              aria-describedby={descricao("telefone", true)}
            />
          </Campo>

          <fieldset aria-describedby={erro("categoria") ? ids("categoria").erro : undefined}>
            <legend className="label">Você é</legend>
            <div className="grid gap-3">
              {CATEGORIAS.map((c, i) => {
                const marcado = valores.categoria === c;
                return (
                  <label
                    key={c}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl p-4 transition-colors ${
                      marcado ? "bg-brand-100" : erro("categoria") ? "bg-red-50" : "bg-canvas hover:bg-brand-50"
                    }`}
                  >
                    <input
                      ref={
                        i === 0
                          ? (el) => {
                              elementos.current.categoria = el;
                            }
                          : undefined
                      }
                      type="radio"
                      name={`${uid}-categoria`}
                      value={c}
                      checked={marcado}
                      onChange={() => {
                        mudar("categoria", c);
                        tocar("categoria");
                      }}
                      className="mt-0.5 size-6 shrink-0 accent-brand-600"
                    />
                    <span>
                      <span className="block text-lg font-bold text-ink">{categoriaLabels[c]}</span>
                      <span className="hint block">{categoriaDescricoes[c]}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            {erro("categoria") ? <MensagemErro id={ids("categoria").erro}>{erro("categoria")}</MensagemErro> : null}
          </fieldset>

          <Campo id={`${uid}-cidade`} rotulo="Cidade onde mora" erro={erro("municipio")} idErro={ids("municipio").erro}>
            <input
              ref={(el) => {
                elementos.current.municipio = el;
              }}
              id={`${uid}-cidade`}
              className="input"
              list={`${uid}-cidades`}
              value={valores.municipio}
              onChange={(e) => mudar("municipio", e.target.value)}
              onBlur={() => tocar("municipio")}
              autoComplete="address-level2"
              maxLength={80}
              aria-invalid={Boolean(erro("municipio"))}
              aria-describedby={descricao("municipio")}
            />
            <datalist id={`${uid}-cidades`}>
              {cidades.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </Campo>

          {/* Campo escondido: pessoas não veem; robôs preenchem. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label>
              Site
              <input
                tabIndex={-1}
                autoComplete="off"
                value={valores.site}
                onChange={(e) => mudar("site", e.target.value)}
              />
            </label>
          </div>

          <div>
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-2xl p-4 ${
                erro("aceitePrivacidade") ? "bg-red-50" : "bg-canvas"
              }`}
            >
              <input
                ref={(el) => {
                  elementos.current.aceitePrivacidade = el;
                }}
                type="checkbox"
                checked={valores.aceitePrivacidade}
                onChange={(e) => {
                  mudar("aceitePrivacidade", e.target.checked);
                  tocar("aceitePrivacidade");
                }}
                className="mt-0.5 size-6 shrink-0 accent-brand-600"
                aria-invalid={Boolean(erro("aceitePrivacidade"))}
                aria-describedby={erro("aceitePrivacidade") ? ids("aceitePrivacidade").erro : undefined}
              />
              <span className="text-ink-2">
                Concordo que o sindicato use meus dados para esta inscrição e para falar comigo sobre os cursos.{" "}
                <a href="/politica-de-privacidade" target="_blank" className="link">
                  Ler a política de privacidade
                </a>
              </span>
            </label>
            {erro("aceitePrivacidade") ? (
              <MensagemErro id={ids("aceitePrivacidade").erro}>{erro("aceitePrivacidade")}</MensagemErro>
            ) : null}
          </div>
        </div>

        {falha ? (
          <div role="alert" className="mt-6 rounded-2xl bg-red-50 p-5">
            <p className="flex items-center gap-2 text-lg font-bold text-red-800">
              <AlertCircle className="size-5 shrink-0" aria-hidden />
              {falha.titulo}
            </p>
            <p className="mt-1 text-red-900">{falha.mensagem}</p>
            {falha.status === 409 || falha.status === 503 ? (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                {falha.status === 409 ? (
                  <Link href="/minhas-inscricoes" className="btn btn-secondary">
                    Ver minhas inscrições
                  </Link>
                ) : null}
                {zap ? (
                  <a href={zap} target="_blank" rel="noopener noreferrer" className="btn btn-zap">
                    <MessageCircle className="size-5" aria-hidden />
                    Falar com o sindicato
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        <button type="submit" className="btn btn-primary btn-lg mt-7 w-full" disabled={enviando}>
          {enviando ? (
            <>
              <Loader2 className="size-5 animate-spin" aria-hidden />
              Enviando…
            </>
          ) : (
            <>{cheia ? "Entrar na lista de espera" : "Confirmar inscrição"}</>
          )}
        </button>

        <p className="mt-4 flex items-start justify-center gap-2 text-center text-[0.9375rem] text-ink-3">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden />
          Seus dados ficam só com o sindicato e o SENAR-SP.
        </p>
        {zap ? (
          <p className="mt-2 text-center text-[0.9375rem] text-ink-3">
            Com dificuldade?{" "}
            <a href={zap} target="_blank" rel="noopener noreferrer" className="link">
              Peça ajuda no WhatsApp
            </a>
          </p>
        ) : null}
      </form>
    </div>
  );
}

function Campo({
  id,
  rotulo,
  dica,
  idDica,
  erro,
  idErro,
  children,
}: {
  id: string;
  rotulo: string;
  dica?: string;
  idDica?: string;
  erro: string | null;
  idErro: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {rotulo}
      </label>
      {children}
      {dica && !erro ? (
        <p id={idDica} className="hint mt-1.5">
          {dica}
        </p>
      ) : null}
      {erro ? <MensagemErro id={idErro}>{erro}</MensagemErro> : null}
    </div>
  );
}

function MensagemErro({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="field-error">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      {children}
    </p>
  );
}

/** Resumo curto do curso no topo do formulário (celular). */
function ResumoCompacto({ turma }: { turma: TurmaPublica }) {
  const horario = horarioDoDia(turma.encontros);
  return (
    <div className="mt-5 flex gap-3 rounded-2xl bg-canvas p-3.5 lg:hidden">
      <CalendarioInicio turma={turma} />
      <div className="min-w-0">
        <p className="font-display text-xl leading-snug font-semibold text-brand-950">{turma.cursoNome}</p>
        <p className="mt-1 text-[0.9375rem] leading-snug text-ink-2">
          {diasPorExtenso(turma.encontros)}
          {horario ? `, das ${horario}` : ""}
        </p>
        <p className="mt-0.5 text-[0.9375rem] leading-snug text-ink-2">{turma.local}</p>
      </div>
    </div>
  );
}

export function ResumoTurma({ turma }: { turma: TurmaPublica }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex gap-4">
        <CalendarioInicio turma={turma} />
        <div className="min-w-0">
          <p className="text-[0.9375rem] font-semibold text-ink-3">Curso escolhido</p>
          <h2 className="mt-0.5 text-xl">{turma.cursoNome}</h2>
          <div className="mt-2">
            <SeloVagas vagas={turma.vagasRestantes} />
          </div>
        </div>
      </div>
      <div className="mt-5 border-t border-line pt-5">
        <DetalhesTurma turma={turma} />
      </div>
    </section>
  );
}

const visualDoStatus = {
  confirmada: { Icone: CheckCircle2, cor: "text-brand-600" },
  pendente: { Icone: Clock3, cor: "text-accent-600" },
  lista_espera: { Icone: ListOrdered, cor: "text-ink-3" },
} as const;

function Confirmacao({ feita }: { feita: InscricaoFeita }) {
  const visual = visualDoStatus[feita.status as keyof typeof visualDoStatus] ?? visualDoStatus.pendente;
  const { Icone } = visual;
  const nome = feita.primeiroNome;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="card p-6 text-center sm:p-10">
        <Icone className={`mx-auto size-16 ${visual.cor}`} strokeWidth={1.75} aria-hidden />
        <h1
          ref={(el) => el?.focus()}
          tabIndex={-1}
          className="mt-5 text-[1.875rem] outline-none sm:text-[2.25rem]"
        >
          {feita.titulo}
        </h1>
        {nome ? <p className="mt-2 text-xl font-bold text-brand-800">Pronto, {nome}!</p> : null}
        <p className="mx-auto mt-3 max-w-lg text-lg text-ink-2">{feita.mensagem}</p>
      </div>

      <div className="mt-5">
        <ResumoTurma turma={feita.turma} />
      </div>

      <section className="card mt-5 p-6 sm:p-8" aria-labelledby="proximos-passos">
        <h2 id="proximos-passos" className="text-xl">
          E agora?
        </h2>
        <ol className="mt-4 grid gap-4">
          {[
            "Fique de olho no WhatsApp: é por lá que o sindicato fala com você.",
            "Para ver sua inscrição depois, toque em “Minhas inscrições”, no alto da página. Neste celular ela já fica salva.",
            "Para ganhar o certificado do SENAR, é preciso ir em todas as aulas, de manhã e de tarde.",
          ].map((texto, i) => (
            <li key={texto} className="flex gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-600 font-extrabold text-white">
                {i + 1}
              </span>
              <span className="pt-0.5 text-ink-2">{texto}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link href="/minhas-inscricoes" className="btn btn-primary btn-lg flex-1">
          Ver minhas inscrições
        </Link>
        <Link href="/#cursos" className="btn btn-secondary btn-lg flex-1">
          Ver outros cursos
        </Link>
      </div>
    </div>
  );
}
