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
      return v.nome.trim() ? "Informe o nome completo, com sobrenome." : "Informe o nome completo.";
    case "cpf": {
      const d = somenteDigitos(v.cpf);
      if (!d) return "Informe o CPF.";
      if (d.length < 11) return "O CPF deve ter 11 dígitos.";
      return cpfValido(d) ? null : "CPF inválido. Verifique os números informados.";
    }
    case "dataNascimento":
      if (!v.dataNascimento) return "Informe a data de nascimento.";
      if (!/^\d{2}\/\d{2}\/\d{4}$/.test(v.dataNascimento)) return "Use o formato dd/mm/aaaa, por exemplo 15/03/1980.";
      return parseDataNascimento(v.dataNascimento) ? null : "Data de nascimento inválida.";
    case "telefone":
      if (!somenteDigitos(v.telefone)) return "Informe o telefone com DDD.";
      return normalizarTelefone(v.telefone) ? null : "Telefone inválido. Exemplo: (12) 99999-9999.";
    case "categoria":
      return v.categoria ? null : "Selecione uma das opções.";
    case "municipio":
      return v.municipio.trim().length >= 2 ? null : "Informe o município de residência.";
    case "aceitePrivacidade":
      return v.aceitePrivacidade ? null : "Para concluir a inscrição, é necessário aceitar a Política de Privacidade.";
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
  const zap = linkWhatsappSindicato(`Olá! Gostaria de ajuda com a inscrição no curso "${turma.cursoNome}".`);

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
      <aside className="hidden lg:sticky lg:top-24 lg:order-2 lg:block" aria-label="Curso selecionado">
        <ResumoTurma turma={turma} />
      </aside>

      <form onSubmit={enviar} noValidate className="card p-5 sm:p-8 lg:order-1">
        <h1 className="text-[1.75rem] sm:text-[2rem]">{cheia ? "Inscrição na lista de espera" : "Ficha de inscrição"}</h1>
        <p className="mt-1 text-lg text-ink-2 sm:mt-2">
          {cheia
            ? "As vagas desta turma estão preenchidas. Em caso de desistência, o Sindicato Rural entra em contato pelo WhatsApp informado."
            : "Preencha os dados abaixo. Todos os campos são obrigatórios."}
        </p>
        <ResumoCompacto turma={turma} />

        {tentouEnviar && ORDEM.some((c) => erro(c)) ? (
          <p role="alert" className="mt-6 flex gap-3 rounded-2xl bg-red-50 p-4 font-semibold text-red-800">
            <AlertCircle className="mt-0.5 size-5 shrink-0" aria-hidden />
            Corrija os campos indicados para concluir a inscrição.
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
            rotulo="Telefone (WhatsApp)"
            dica="Número utilizado pelo Sindicato Rural para confirmar a vaga e enviar as orientações da turma."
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
            <legend className="label">Categoria</legend>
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

          <Campo id={`${uid}-cidade`} rotulo="Município de residência" erro={erro("municipio")} idErro={ids("municipio").erro}>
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
                Declaro que li e concordo com a{" "}
                <a href="/politica-de-privacidade" target="_blank" className="link">
                  Política de Privacidade
                </a>{" "}
                e autorizo o uso dos meus dados para a inscrição e para o contato do Sindicato Rural sobre os cursos.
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
                    Consultar minhas inscrições
                  </Link>
                ) : null}
                {zap ? (
                  <a href={zap} target="_blank" rel="noopener noreferrer" className="btn btn-zap">
                    <MessageCircle className="size-5" aria-hidden />
                    Falar com o Sindicato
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

        <p className="mt-4 flex items-center justify-center gap-2 text-[0.9375rem] text-ink-3">
          <ShieldCheck className="size-4 shrink-0 text-brand-600" aria-hidden />
          Dados pessoais tratados conforme a LGPD.
        </p>
        {zap ? (
          <p className="mt-2 text-center text-[0.9375rem] text-ink-3">
            Precisa de ajuda com a inscrição?{" "}
            <a href={zap} target="_blank" rel="noopener noreferrer" className="link whitespace-nowrap">
              Atendimento pelo WhatsApp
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
          <p className="text-[0.9375rem] font-semibold text-ink-3">Curso selecionado</p>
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
        <p className="mx-auto mt-3 max-w-lg text-lg text-ink-2">{feita.mensagem}</p>
      </div>

      <div className="mt-5">
        <ResumoTurma turma={feita.turma} />
      </div>

      <section className="card mt-5 p-6 sm:p-8" aria-labelledby="proximos-passos">
        <h2 id="proximos-passos" className="text-xl">
          Próximos passos
        </h2>
        <ol className="mt-4 grid gap-4">
          {[
            "Acompanhe as mensagens no WhatsApp informado: a confirmação da vaga e as orientações da turma serão enviadas por esse canal.",
            "A situação da inscrição pode ser consultada a qualquer momento em “Minhas inscrições”, no topo da página.",
            "Para receber o certificado do SENAR-SP, é obrigatória a presença em 100% da carga horária, em todos os períodos do curso.",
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
          Acompanhar inscrição
        </Link>
        <Link href="/#cursos" className="btn btn-secondary btn-lg flex-1">
          Ver outros cursos
        </Link>
      </div>
    </div>
  );
}
