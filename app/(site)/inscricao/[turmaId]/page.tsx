import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarX2, MessageCircle } from "lucide-react";
import { FormularioInscricao, ResumoTurma } from "@/components/aluno/formulario-inscricao";
import type { TurmaPublica } from "@/lib/api-types";
import { obterRepo } from "@/lib/server/get-repo";
import { obterTurmaPublica } from "@/lib/server/services-publico";
import { cidadesDaRegiao, linkWhatsappSindicato } from "@/lib/site-content";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ turmaId: string }> };

async function carregar(turmaId: string): Promise<TurmaPublica | null | "desligado"> {
  const repo = obterRepo();
  if (!repo) return "desligado";
  return obterTurmaPublica(repo, turmaId);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const turma = await carregar((await params).turmaId);
  if (!turma || turma === "desligado") return { title: "Inscrição", robots: { index: false } };
  return {
    title: `Inscrição: ${turma.cursoNome}`,
    description: `Inscrição gratuita no curso ${turma.cursoNome}, do SENAR-SP, em ${turma.municipio}.`,
  };
}

export default async function PaginaInscricao({ params }: Props) {
  const turma = await carregar((await params).turmaId);
  if (!turma) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 pt-3 pb-12 sm:px-6 sm:pt-8 sm:pb-16">
      <Link
        href="/#cursos"
        className="link mb-3 inline-flex min-h-11 items-center sm:mb-5"
      >
        Voltar aos cursos
      </Link>

      {turma === "desligado" ? (
        <Aviso
          titulo="Inscrições online em breve"
          texto="No momento, as inscrições são realizadas diretamente com o Sindicato Rural."
        />
      ) : turma.aceitaInscricao ? (
        <FormularioInscricao turma={turma} cidades={cidadesDaRegiao} />
      ) : (
        <div className="mx-auto grid max-w-2xl gap-5">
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
    <div className="card mx-auto flex max-w-2xl flex-col items-center px-6 py-10 text-center">
      <CalendarX2 className="size-14 text-accent-600" strokeWidth={1.75} aria-hidden />
      <h1 className="mt-4 text-2xl sm:text-3xl">{titulo}</h1>
      <p className="mt-2 max-w-md text-lg text-ink-2">{texto}</p>
      <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Link href="/#cursos" className="btn btn-secondary btn-lg">
          Ver cursos abertos
        </Link>
        {zap ? (
          <a href={zap} target="_blank" rel="noopener noreferrer" className="btn btn-zap btn-lg">
            <MessageCircle className="size-6" aria-hidden />
            Falar com o Sindicato
          </a>
        ) : null}
      </div>
    </div>
  );
}
