import Link from "next/link";
import { SearchX } from "lucide-react";
import { AjudaFlutuante } from "@/components/site/ajuda-flutuante";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export default function NaoEncontrado() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="card flex flex-col items-center px-6 py-12 text-center">
          <SearchX className="size-14 text-brand-600" strokeWidth={1.75} aria-hidden />
          <h1 className="mt-4 text-2xl sm:text-3xl">Página não encontrada</h1>
          <p className="mt-2 max-w-md text-lg text-ink-2">
            O link pode estar errado ou a turma não está mais no site. Veja os cursos abertos.
          </p>
          <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link href="/#cursos" className="btn btn-primary btn-lg">
              Ver cursos abertos
            </Link>
            <Link href="/minhas-inscricoes" className="btn btn-secondary btn-lg">
              Minhas inscrições
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
      <AjudaFlutuante />
    </>
  );
}
