import Link from "next/link";
import { ClipboardList } from "lucide-react";
import { Brand } from "@/components/ui/brand";

const links = [
  { href: "/#cursos", label: "Cursos" },
  { href: "/#como-funciona", label: "Como funciona" },
  { href: "/#duvidas", label: "Perguntas frequentes" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:h-[4.5rem] sm:px-6">
        <Brand />

        <nav aria-label="Principal" className="flex items-center gap-2">
          <ul className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="rounded-lg px-3 py-2 font-semibold text-ink-2 transition-colors hover:bg-brand-50 hover:text-brand-800"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>

          {/* Celular: ícone com o nome embaixo, como nos aplicativos. */}
          <Link
            href="/minhas-inscricoes"
            aria-label="Minhas inscrições"
            className="flex min-h-12 min-w-16 flex-col items-center justify-center rounded-xl px-1.5 text-center text-xs leading-tight font-bold text-brand-800 hover:bg-brand-50 sm:hidden"
          >
            <ClipboardList className="mb-0.5 size-6" aria-hidden />
            Minhas
            <br />
            inscrições
          </Link>
          <Link href="/minhas-inscricoes" className="btn btn-secondary btn-sm ml-2 hidden sm:inline-flex">
            <ClipboardList className="size-5" aria-hidden />
            Minhas inscrições
          </Link>
        </nav>
      </div>
    </header>
  );
}
