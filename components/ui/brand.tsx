import Image from "next/image";
import Link from "next/link";

/** Logo e nome do sindicato. */
export function Brand({ tom = "escuro", href = "/" }: { tom?: "escuro" | "claro"; href?: string | null }) {
  const conteudo = (
    <span className="flex items-center gap-2.5 sm:gap-3">
      <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-white sm:size-12">
        <Image src="/logo-sindicato.png" alt="" width={96} height={96} className="size-full object-contain" preload />
      </span>
      <span className="leading-tight">
        <span className={`block text-xs font-semibold sm:text-[0.8125rem] ${tom === "claro" ? "text-brand-100" : "text-ink-3"}`}>
          Sindicato Rural de
        </span>
        <span
          className={`block font-display text-base font-semibold sm:text-lg ${
            tom === "claro" ? "text-white" : "text-brand-900"
          }`}
        >
          São José dos Campos
        </span>
      </span>
    </span>
  );

  if (!href) return conteudo;
  return (
    <Link href={href} aria-label="Sindicato Rural de São José dos Campos: página inicial" className="rounded-xl">
      {conteudo}
    </Link>
  );
}
