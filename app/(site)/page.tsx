import Image from "next/image";
import Link from "next/link";
import { CalendarClock, Check, MessageCircle, Plus } from "lucide-react";
import { CartaoTurma } from "@/components/site/cartao-turma";
import type { ModoSistema, TurmaPublica } from "@/lib/api-types";
import { modoDoSistema } from "@/lib/server/config";
import { obterRepo } from "@/lib/server/get-repo";
import { listarTurmasPublicas } from "@/lib/server/services-publico";
import { faq, linkWhatsappSindicato, passos } from "@/lib/site-content";
import { categoriaDescricoes, categoriaLabels, type CategoriaAluno } from "@/lib/types";

export const dynamic = "force-dynamic";

async function carregarTurmas(): Promise<TurmaPublica[] | null> {
  const repo = obterRepo();
  if (!repo) return [];
  try {
    return await listarTurmasPublicas(repo);
  } catch (erro) {
    console.error("[inicio] não foi possível carregar as turmas", erro);
    return null;
  }
}

export default async function Inicio() {
  const modo = modoDoSistema();
  const turmas = await carregarTurmas();
  const zap = linkWhatsappSindicato();

  return (
    <>
      <Destaque totalCursos={turmas?.length ?? 0} />

      <section id="cursos" aria-labelledby="titulo-cursos" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-16">
        <h2 id="titulo-cursos" className="text-[1.75rem] sm:text-4xl">
          Inscrições abertas
        </h2>
        <p className="mt-1 text-lg text-ink-2 sm:mt-2">
          Selecione o curso para conferir datas, local e vagas e realizar a inscrição.
        </p>

        {turmas && turmas.length > 0 ? (
          <div className="mt-6 grid gap-5 sm:mt-8 md:grid-cols-2">
            {turmas.map((t) => (
              <CartaoTurma key={t.id} turma={t} />
            ))}
          </div>
        ) : (
          <SemCursos modo={modo} erro={turmas === null} zap={zap} />
        )}

        <div className="mt-8 flex flex-col gap-4 rounded-[1.25rem] bg-accent-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="font-display text-[1.375rem] font-semibold text-brand-950">Acompanhe sua inscrição</p>
            <p className="mt-0.5 text-ink-2">
              Consulte a situação da vaga e, após a conclusão do curso, faça o download do certificado.
            </p>
          </div>
          <Link href="/minhas-inscricoes" className="btn btn-primary btn-lg shrink-0">
            Consultar inscrição
          </Link>
        </div>
      </section>

      <section id="como-funciona" aria-labelledby="titulo-como" className="border-y border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <h2 id="titulo-como" className="text-[1.75rem] sm:text-4xl">
            Como funciona
          </h2>
          <ol className="mt-6 grid gap-x-10 gap-y-6 sm:mt-10 md:grid-cols-3">
            {passos.map((p, i) => (
              <li key={p.titulo} className="flex gap-4 md:block">
                <span className="w-8 shrink-0 font-display text-[2.75rem] leading-none font-semibold text-accent-500 md:block md:w-auto md:text-[3.5rem]" aria-hidden>
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-[1.375rem] md:mt-3">{p.titulo}</h3>
                  <p className="mt-1.5 text-ink-2">{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="titulo-quem" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 id="titulo-quem" className="text-[1.75rem] sm:text-4xl">
          Quem pode participar
        </h2>
        <p className="mt-2 text-lg text-ink-2">Os cursos do SENAR-SP são destinados ao público do meio rural:</p>
        <ul className="mt-6 grid divide-y divide-line sm:mt-8 md:grid-cols-3 md:gap-10 md:divide-y-0">
          {(Object.keys(categoriaLabels) as CategoriaAluno[]).map((c) => (
            <li key={c} className="py-5 first:pt-0 md:py-0">
              <h3 className="text-[1.375rem]">{categoriaLabels[c]}</h3>
              <p className="mt-1.5 text-ink-2">{categoriaDescricoes[c]}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="duvidas" aria-labelledby="titulo-duvidas" className="border-t border-line bg-white">
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
          <h2 id="titulo-duvidas" className="text-[1.75rem] sm:text-4xl">
            Perguntas frequentes
          </h2>
          <div className="mt-6 divide-y divide-line border-y border-line sm:mt-8">
            {faq.map((f) => (
              <details key={f.pergunta} className="group">
                <summary className="flex min-h-16 items-center justify-between gap-4 py-4 text-lg font-bold text-brand-950 hover:text-brand-700">
                  {f.pergunta}
                  <Plus className="size-6 shrink-0 text-brand-600 transition-transform group-open:rotate-45" aria-hidden />
                </summary>
                <p className="pr-10 pb-5 text-ink-2">{f.resposta}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-brand-700">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl text-white sm:text-3xl">Fale com o Sindicato Rural</h2>
            <p className="mt-2 max-w-xl text-lg text-brand-100">
              Nossa equipe orienta sobre os cursos disponíveis e auxilia na realização da inscrição.
            </p>
          </div>
          {zap ? (
            <a href={zap} target="_blank" rel="noopener noreferrer" className="btn btn-zap btn-lg w-full md:w-auto">
              <MessageCircle className="size-6" aria-hidden />
              Atendimento pelo WhatsApp
            </a>
          ) : (
            <a href="#contato" className="btn btn-accent btn-lg w-full md:w-auto">
              Canais de atendimento
            </a>
          )}
        </div>
      </section>
    </>
  );
}

function Destaque({ totalCursos }: { totalCursos: number }) {
  return (
    <section className="border-b border-line bg-white">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-7 sm:px-6 sm:py-14 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
        <div>
          <h1 className="text-[2.125rem] leading-[1.06] sm:text-[3.25rem] lg:text-[3.75rem]">
            Cursos gratuitos para quem vive do campo
          </h1>
          <p className="mt-3 max-w-xl text-lg text-ink-2 sm:mt-4 sm:text-xl">
            Cursos do SENAR-SP para produtores, trabalhadores rurais e suas famílias, em turmas organizadas pelo Sindicato
            Rural de São José dos Campos.
          </p>
          <div className="mt-7 hidden gap-3 sm:flex">
            <a href="#cursos" className="btn btn-accent btn-lg">
              {totalCursos > 0 ? `Ver ${totalCursos === 1 ? "o curso aberto" : `os ${totalCursos} cursos abertos`}` : "Ver cursos"}
            </a>
            <Link href="/minhas-inscricoes" className="btn btn-secondary btn-lg">
              Consultar inscrição
            </Link>
          </div>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 font-semibold text-ink-2 sm:mt-7 sm:gap-x-6">
            {["Cursos gratuitos", "Certificado do SENAR-SP", "Instrutores credenciados"].map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <Check className="size-5 text-brand-600" strokeWidth={3} aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="hidden lg:block">
          <Image
            src="/curso-no-campo.webp"
            alt="Turma em aula prática de um curso no campo"
            width={1600}
            height={900}
            sizes="(min-width: 1152px) 470px, 40vw"
            className="aspect-[4/3] w-full rounded-3xl object-cover"
          />
        </div>
      </div>
    </section>
  );
}

function SemCursos({ modo, erro, zap }: { modo: ModoSistema; erro: boolean; zap: string | null }) {
  const titulo = erro
    ? "Não foi possível carregar os cursos"
    : modo === "desligado"
      ? "Inscrições online em breve"
      : "Nenhum curso com inscrições abertas no momento";
  const texto = erro
    ? "Tente novamente em alguns instantes. Se o problema persistir, entre em contato com o Sindicato Rural."
    : modo === "desligado"
      ? "No momento, as inscrições são realizadas diretamente com o Sindicato Rural."
      : "Novas turmas são abertas ao longo do ano. Entre em contato com o Sindicato Rural para receber informações sobre as próximas turmas.";

  return (
    <div className="card mt-8 flex flex-col items-center px-6 py-12 text-center">
      <CalendarClock className="size-14 text-brand-600" strokeWidth={1.75} aria-hidden />
      <h3 className="mt-4 text-2xl">{titulo}</h3>
      <p className="mt-2 max-w-md text-lg text-ink-2">{texto}</p>
      {zap ? (
        <a href={zap} target="_blank" rel="noopener noreferrer" className="btn btn-zap btn-lg mt-6">
          <MessageCircle className="size-6" aria-hidden />
          Atendimento pelo WhatsApp
        </a>
      ) : (
        <a href="#contato" className="btn btn-secondary btn-lg mt-6">
          Canais de atendimento
        </a>
      )}
    </div>
  );
}
