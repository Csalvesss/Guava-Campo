"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import {
  AlertCircle,
  Award,
  Ban,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileText,
  ListOrdered,
  Loader2,
  MessageCircle,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { CalendarioInicio, DetalhesTurma } from "@/components/site/cartao-turma";
import type { ConsultaAluno, InscricaoDoAluno } from "@/lib/api-types";
import { FREQUENCIA_MINIMA, STATUS_INSCRICAO_ATIVA } from "@/lib/business-rules";
import {
  assinarAcesso,
  baixarCertificado,
  consultarComAcesso,
  consultarComCpf,
  esquecerAparelho,
  guardarAcessoNoAparelho,
  lerAcessoDoAparelho,
  type Falha,
} from "@/lib/client/aluno";
import { formatFullDate } from "@/lib/dates";
import { linkWhatsappSindicato } from "@/lib/site-content";
import { cpfValido, formatarCpf, mascaraData, parseDataNascimento, somenteDigitos } from "@/lib/validation";

type Consulta = { token: string; aluno: ConsultaAluno };

export function MinhasInscricoes() {
  // undefined = ainda não leu o celular (primeira renderização no servidor).
  const token = useSyncExternalStore(assinarAcesso, lerAcessoDoAparelho, () => undefined);
  const [consulta, setConsulta] = useState<Consulta | null>(null);
  const [falhaCarga, setFalhaCarga] = useState<{ token: string; falha: Falha } | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (!token || consulta?.token === token) return;
    let cancelado = false;
    consultarComAcesso(token).then((r) => {
      if (cancelado) return;
      if (r.ok) setConsulta({ token, aluno: r.dados.aluno });
      else if (r.status === 401 || r.status === 404) esquecerAparelho();
      else setFalhaCarga({ token, falha: r });
    });
    return () => {
      cancelado = true;
    };
  }, [token, consulta?.token, tentativa]);

  function sair() {
    setConsulta(null);
    esquecerAparelho();
    window.scrollTo({ top: 0 });
  }

  if (token === null) {
    return (
      <Entrar
        aoEntrar={(novo) => {
          setConsulta(novo);
          guardarAcessoNoAparelho(novo.token);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }
  if (token && consulta?.token === token) return <Lista consulta={consulta} aoSair={sair} />;
  if (token && falhaCarga?.token === token) {
    return (
      <Mensagem
        Icone={AlertCircle}
        titulo={falhaCarga.falha.titulo}
        texto={falhaCarga.falha.mensagem}
        acao={
          <button
            type="button"
            className="btn btn-primary btn-lg"
            onClick={() => {
              setFalhaCarga(null);
              setTentativa((n) => n + 1);
            }}
          >
            Tentar novamente
          </button>
        }
      />
    );
  }
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-ink-2" role="status">
      <Loader2 className="size-8 animate-spin text-brand-600" aria-hidden />
      <p className="text-lg font-semibold">Carregando suas inscrições…</p>
    </div>
  );
}

/* ---------------- Entrar com CPF e data de nascimento ---------------- */

function Entrar({ aoEntrar }: { aoEntrar: (c: Consulta) => void }) {
  const uid = useId();
  const [cpf, setCpf] = useState("");
  const [nascimento, setNascimento] = useState("");
  const [erros, setErros] = useState<{ cpf?: string; nascimento?: string }>({});
  const [falha, setFalha] = useState<Falha | null>(null);
  const [enviando, setEnviando] = useState(false);
  const refCpf = useRef<HTMLInputElement>(null);
  const refNasc = useRef<HTMLInputElement>(null);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (enviando) return;
    const digitos = somenteDigitos(cpf);
    const novos = {
      cpf: !digitos
        ? "Informe o CPF."
        : digitos.length < 11
          ? "O CPF deve ter 11 dígitos."
          : cpfValido(digitos)
            ? undefined
            : "CPF inválido. Verifique os números informados.",
      nascimento: !nascimento
        ? "Informe a data de nascimento."
        : parseDataNascimento(nascimento)
          ? undefined
          : "Use o formato dd/mm/aaaa, por exemplo 15/03/1980.",
    };
    setErros(novos);
    setFalha(null);
    if (novos.cpf) return refCpf.current?.focus();
    if (novos.nascimento) return refNasc.current?.focus();

    setEnviando(true);
    const r = await consultarComCpf(cpf, nascimento);
    setEnviando(false);
    if (r.ok) aoEntrar({ token: r.dados.token, aluno: r.dados.aluno });
    else setFalha(r);
  }

  const zap = linkWhatsappSindicato("Olá! Preciso de ajuda para consultar minhas inscrições no site.");

  return (
    <div className="mx-auto max-w-xl">
      <form onSubmit={enviar} noValidate className="card p-6 sm:p-8">
        <h1 className="text-[1.875rem] sm:text-[2.25rem]">Minhas inscrições</h1>
        <p className="mt-2 text-lg text-ink-2">
          Informe o CPF e a data de nascimento para consultar suas inscrições e fazer o download de certificados.
        </p>

        <div className="mt-6 grid gap-5">
          <div>
            <label htmlFor={`${uid}-cpf`} className="label">
              CPF
            </label>
            <input
              ref={refCpf}
              id={`${uid}-cpf`}
              className="input"
              value={cpf}
              onChange={(e) => {
                setCpf(formatarCpf(e.target.value));
                if (erros.cpf) setErros((x) => ({ ...x, cpf: undefined }));
              }}
              inputMode="numeric"
              autoComplete="off"
              placeholder="000.000.000-00"
              aria-invalid={Boolean(erros.cpf)}
              aria-describedby={erros.cpf ? `${uid}-cpf-erro` : undefined}
            />
            {erros.cpf ? <Erro id={`${uid}-cpf-erro`}>{erros.cpf}</Erro> : null}
          </div>
          <div>
            <label htmlFor={`${uid}-nasc`} className="label">
              Data de nascimento
            </label>
            <input
              ref={refNasc}
              id={`${uid}-nasc`}
              className="input"
              value={nascimento}
              onChange={(e) => {
                setNascimento(mascaraData(e.target.value));
                if (erros.nascimento) setErros((x) => ({ ...x, nascimento: undefined }));
              }}
              inputMode="numeric"
              autoComplete="bday"
              placeholder="dd/mm/aaaa"
              aria-invalid={Boolean(erros.nascimento)}
              aria-describedby={erros.nascimento ? `${uid}-nasc-erro` : undefined}
            />
            {erros.nascimento ? <Erro id={`${uid}-nasc-erro`}>{erros.nascimento}</Erro> : null}
          </div>
        </div>

        {falha ? (
          <div role="alert" className="mt-6 rounded-2xl bg-red-50 p-5">
            <p className="flex items-center gap-2 text-lg font-bold text-red-800">
              <AlertCircle className="size-5 shrink-0" aria-hidden />
              {falha.status === 404 ? "Inscrição não localizada" : falha.titulo}
            </p>
            <p className="mt-1 text-red-900">{falha.mensagem}</p>
          </div>
        ) : null}

        <button type="submit" className="btn btn-primary btn-lg mt-7 w-full" disabled={enviando}>
          {enviando ? (
            <>
              <Loader2 className="size-5 animate-spin" aria-hidden />
              Consultando…
            </>
          ) : (
            "Consultar inscrições"
          )}
        </button>
        <p className="mt-4 text-center text-[0.9375rem] text-ink-3">
          Após a consulta, o acesso permanece salvo neste dispositivo por até 180 dias.
        </p>
      </form>

      <div className="mt-5 grid gap-3 text-center">
        <p className="text-ink-2">
          Ainda não possui inscrição?{" "}
          <Link href="/#cursos" className="link whitespace-nowrap">
            Ver cursos abertos
          </Link>
        </p>
        {zap ? (
          <p className="text-ink-2">
            Precisa de ajuda?{" "}
            <a href={zap} target="_blank" rel="noopener noreferrer" className="link whitespace-nowrap">
              Atendimento pelo WhatsApp
            </a>
          </p>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- Lista de inscrições ---------------- */

function Lista({ consulta, aoSair }: { consulta: Consulta; aoSair: () => void }) {
  const { aluno, token } = consulta;
  const ativas = aluno.inscricoes.filter((i) => STATUS_INSCRICAO_ATIVA.includes(i.status) && i.statusTurma !== "cancelada");
  const anteriores = aluno.inscricoes.filter((i) => !ativas.includes(i));

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-lg font-bold text-brand-700">Olá, {aluno.primeiroNome}</p>
      <h1 className="mt-1 text-[1.75rem] sm:text-[2.25rem]">Minhas inscrições</h1>

      {aluno.inscricoes.length === 0 ? (
        <Mensagem
          Icone={ClipboardList}
          titulo="Nenhuma inscrição registrada"
          texto="Não há inscrições registradas para este CPF. Confira os cursos com inscrições abertas."
          acao={
            <Link href="/#cursos" className="btn btn-primary btn-lg">
              Ver cursos abertos
            </Link>
          }
        />
      ) : (
        <>
          {ativas.length > 0 ? (
            <section aria-label="Próximos cursos" className="mt-6 grid gap-5">
              {ativas.map((i) => (
                <CartaoInscricao key={i.id} inscricao={i} token={token} />
              ))}
            </section>
          ) : null}
          {anteriores.length > 0 ? (
            <section aria-labelledby="titulo-anteriores" className="mt-10">
              <h2 id="titulo-anteriores" className="text-2xl">
                Histórico
              </h2>
              <div className="mt-4 grid gap-5">
                {anteriores.map((i) => (
                  <CartaoInscricao key={i.id} inscricao={i} token={token} />
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}

      <div className="mt-10 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-ink-2">
          Em dispositivos compartilhados, encerre o acesso ao concluir a consulta.
        </p>
        <button type="button" onClick={aoSair} className="btn btn-secondary shrink-0">
          Encerrar acesso
        </button>
      </div>
    </div>
  );
}

type Visual = { rotulo: string; Icone: LucideIcon; faixa: string; texto: string };

function visualDaInscricao(i: InscricaoDoAluno): Visual {
  if (i.statusTurma === "cancelada" && i.status !== "concluida") {
    return {
      rotulo: "Turma cancelada",
      Icone: Ban,
      faixa: "bg-slate-100 text-slate-800",
      texto: "Esta turma foi cancelada. O Sindicato Rural informará a abertura de novas turmas.",
    };
  }
  switch (i.status) {
    case "confirmada":
      return {
        rotulo: "Vaga confirmada",
        Icone: CheckCircle2,
        faixa: "bg-brand-100 text-brand-900",
        texto:
          i.statusTurma === "em_andamento"
            ? "Curso em andamento. A presença é obrigatória em todas as aulas, em todos os períodos."
            : "Sua vaga está confirmada. Para receber o certificado, é obrigatória a presença em 100% da carga horária.",
      };
    case "lista_espera":
      return {
        rotulo: "Lista de espera",
        Icone: ListOrdered,
        faixa: "bg-slate-100 text-slate-800",
        texto:
          "As vagas desta turma estão preenchidas. Em caso de desistência, o Sindicato Rural entra em contato pelo WhatsApp.",
      };
    case "concluida":
      return {
        rotulo: "Curso concluído",
        Icone: Award,
        faixa: "bg-accent-100 text-accent-700",
        texto: "Curso concluído. O certificado é emitido pelo SENAR-SP.",
      };
    case "reprovada":
      return {
        rotulo: "Não aprovado",
        Icone: XCircle,
        faixa: "bg-red-50 text-red-800",
        texto:
          "O certificado exige presença em 100% da carga horária. Em caso de dúvida, entre em contato com o Sindicato Rural.",
      };
    case "desistente":
      return {
        rotulo: "Inscrição cancelada",
        Icone: Ban,
        faixa: "bg-slate-100 text-slate-800",
        texto: "Esta inscrição foi cancelada.",
      };
    default:
      return {
        rotulo: "Aguardando confirmação",
        Icone: Clock3,
        faixa: "bg-accent-100 text-accent-700",
        texto: "Inscrição em análise. A confirmação da vaga será enviada pelo WhatsApp.",
      };
  }
}

function CartaoInscricao({ inscricao: i, token }: { inscricao: InscricaoDoAluno; token: string }) {
  const visual = visualDaInscricao(i);
  const { Icone } = visual;
  const mostrarPresenca =
    (i.statusTurma === "em_andamento" || i.status === "concluida" || i.status === "reprovada") && i.percentualFrequencia > 0;

  return (
    <article className="card overflow-hidden">
      <p className={`flex items-center gap-2 px-5 py-3 text-[1.0625rem] font-bold sm:px-6 ${visual.faixa}`}>
        <Icone className="size-5 shrink-0" aria-hidden />
        {visual.rotulo}
      </p>
      <div className="p-5 sm:p-6">
        <div className="flex gap-4">
          <CalendarioInicio turma={i} />
          <div className="min-w-0">
            <h3 className="text-xl sm:text-[1.375rem]">{i.cursoNome}</h3>
            <p className="mt-1 text-[0.9375rem] font-semibold text-ink-3">{i.cargaHoraria} horas</p>
          </div>
        </div>
        <p className="mt-4 text-lg text-ink-2">{visual.texto}</p>

        {i.grupoWhatsapp ? (
          <a href={i.grupoWhatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-zap btn-lg mt-5 w-full">
            <MessageCircle className="size-6" aria-hidden />
            Entrar no grupo da turma
          </a>
        ) : null}

        {i.certificado ? (
          <Certificado certificado={i.certificado} token={token} />
        ) : i.status === "concluida" ? (
          <p className="mt-5 rounded-2xl bg-canvas p-4 text-ink-2">
            O certificado está em processo de emissão. O Sindicato Rural informará quando estiver disponível.
          </p>
        ) : null}

        {mostrarPresenca ? <Presenca percentual={i.percentualFrequencia} /> : null}

        <div className="mt-5 border-t border-line pt-5">
          <DetalhesTurma turma={i} />
        </div>
      </div>
    </article>
  );
}

function Certificado({
  certificado,
  token,
}: {
  certificado: NonNullable<InscricaoDoAluno["certificado"]>;
  token: string;
}) {
  const [baixando, setBaixando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);

  async function baixar() {
    setBaixando(true);
    setFalha(null);
    const erro = await baixarCertificado(token, certificado.id);
    setBaixando(false);
    if (erro) setFalha(erro.mensagem);
  }

  return (
    <div className="mt-5 rounded-2xl bg-accent-50 p-4">
      <button type="button" onClick={baixar} disabled={baixando} className="btn btn-accent btn-lg w-full">
        {baixando ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <FileText className="size-5" aria-hidden />}
        {baixando ? "Baixando…" : "Baixar certificado"}
      </button>
      <p className="mt-3 text-center text-[0.9375rem] text-ink-2">
        Emitido em {formatFullDate(certificado.emitidoEm)} ·{" "}
        <span className="whitespace-nowrap">Código {certificado.codigo}</span>
      </p>
      {falha ? (
        <p role="alert" className="field-error justify-center">
          {falha}
        </p>
      ) : null}
    </div>
  );
}

function Presenca({ percentual }: { percentual: number }) {
  const valor = Math.max(0, Math.min(100, Math.round(percentual)));
  const ok = valor >= FREQUENCIA_MINIMA;
  return (
    <div className="mt-5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-bold text-ink">Frequência</span>
        <span className={`font-extrabold ${ok ? "text-brand-700" : "text-accent-700"}`}>{valor}%</span>
      </div>
      <div
        className="mt-2 h-3 overflow-hidden rounded-full bg-line"
        role="progressbar"
        aria-valuenow={valor}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Frequência no curso"
      >
        <div className={`h-full rounded-full ${ok ? "bg-brand-600" : "bg-accent-400"}`} style={{ width: `${valor}%` }} />
      </div>
      {!ok ? <p className="hint mt-1.5">A certificação exige frequência de 100%.</p> : null}
    </div>
  );
}

function Mensagem({
  Icone,
  titulo,
  texto,
  acao,
}: {
  Icone: LucideIcon;
  titulo: string;
  texto: string;
  acao?: ReactNode;
}) {
  return (
    <div className="card mx-auto mt-6 flex max-w-2xl flex-col items-center px-6 py-10 text-center">
      <Icone className="size-14 text-brand-600" strokeWidth={1.75} aria-hidden />
      <h2 className="mt-4 text-2xl">{titulo}</h2>
      <p className="mt-2 max-w-md text-lg text-ink-2">{texto}</p>
      {acao ? <div className="mt-6">{acao}</div> : null}
    </div>
  );
}

function Erro({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="field-error">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      {children}
    </p>
  );
}
