import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarX2, MessageCircle } from "lucide-react";
import { FormularioInscricao, ResumoTurma, VoltarAosCursos } from "@/components/aluno/formulario-inscricao";
import type { TurmaPublica } from "@/lib/api-types";
import { obterRepo } from "@/lib/server/get-repo";
import { obterTurmaPublica } from "@/lib/server/services-publico";
import { cidadesDaRegiao, linkWhatsappSindicato } from "@/lib/site-content";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ turmaId: string }> };

async function carregar(turmaId: string): Promise<TurmaPublica | null | "desligado" | "indisponivel"> {
  try {
    const repo = obterRepo();
    if (!repo) return "desligado";
    return await obterTurmaPublica(repo, turmaId);
  } catch (erro) {
    console.error("[inscricao] não foi possível carregar a turma", erro);
    return "indisponivel";
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const turma = await carregar((await params).turmaId);
  if (!turma || typeof turma === "string") return { title: "Inscrição", robots: { index: false } };
  return {
    title: `Inscrição: ${turma.cursoNome}`,
    description: `Inscrição gratuita no curso ${turma.cursoNome}, do SENAR-SP, em ${turma.municipio}.`,
  };
}

export default async function PaginaInscricao({ params }: Props) {
  const turma = await carregar((await params).turmaId);
  if (!turma) notFound();
  const comFicha = typeof turma !== "string" && turma.aceitaInscricao;

  return (
    <div className={`mx-auto px-4 pt-3 pb-12 sm:px-6 sm:pt-8 sm:pb-16 ${comFicha ? "max-w-6xl" : "max-w-3xl"}`}>
      {comFicha ? null : <VoltarAosCursos />}

      {turma === "indisponivel" ? (
        <Aviso
          titulo="Não foi possível carregar a turma"
          texto="Tente novamente em alguns instantes. Se o problema persistir, entre em contato com o Sindicato Rural."
        />
      ) : turma === "desligado" ? (
        <Aviso
          titulo="Inscrições online em breve"
          texto="No momento, as inscrições são realizadas diretamente com o Sindicato Rural."
        />
      ) : turma.aceitaInscricao ? (
        <FormularioInscricao turma={turma} cidades={cidadesDaRegiao} />
      ) : (
        <div className="grid gap-6">
          <Aviso
            titulo="Inscrições encerradas"
            texto="O período de inscrições desta turma foi encerrado. Consulte os demais cursos ou entre em contato com o Sindicato Rural para informações sobre as próximas turmas."
          />
          <ResumoTurma turma={turma} />
        </div>
      )}
    </div>
  );
}

function Aviso({ titulo, texto }: { titulo: string; texto: string }) {
  const zap = linkWhatsappSindicato();
  return (
    <div className="card -mx-4 rounded-none px-4 py-8 sm:mx-0 sm:rounded-[1.25rem] sm:p-10">
      <CalendarX2 className="size-10 text-accent-600" strokeWidth={1.75} aria-hidden />
      <h1 className="mt-4 text-[1.875rem] sm:text-[2.25rem]">{titulo}</h1>
      <p className="mt-2 max-w-xl text-lg text-ink-2">{texto}</p>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Link href="/#cursos" className="btn btn-secondary btn-lg">
          Ver cursos abertos
        </Link>
        {zap ? (
          <a href={zap} target="_blank" rel="noopener noreferrer" className="btn btn-zap btn-lg">
            <MessageCircle className="size-6" aria-hidden />
            Atendimento pelo WhatsApp
          </a>
        ) : null}
      </div>
    </div>
  );
}
