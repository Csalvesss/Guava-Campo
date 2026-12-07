import type { ReactNode } from "react";

export type LegalSection = {
  id: string;
  title: string;
  content: ReactNode;
};

/**
 * Página de texto legal (privacidade, cookies). O cabeçalho, o rodapé e a
 * ajuda flutuante vêm do layout de app/(site).
 */
export function LegalPage({
  title,
  description,
  updatedAt,
  sections,
}: {
  title: string;
  description: string;
  updatedAt: string;
  sections: LegalSection[];
}) {
  return (
    <>
      <header className="border-b border-line bg-white">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <h1 className="text-[2rem] leading-tight sm:text-5xl">{title}</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-2">{description}</p>
          <p className="mt-4 text-[0.9375rem] font-semibold text-ink-3">Atualizada em {updatedAt}</p>
        </div>
      </header>

      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[15rem_1fr] lg:gap-12 lg:py-14">
        <nav aria-label="Nesta página" className="card h-fit p-5 lg:sticky lg:top-24">
          <p className="font-bold text-brand-950">Nesta página</p>
          <ol className="mt-3 space-y-2">
            {sections.map((section, index) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="flex gap-2.5 text-ink-2 hover:text-brand-700">
                  <span className="font-bold text-brand-600 tabular-nums">{index + 1}.</span>
                  <span>{section.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="min-w-0">
          {sections.map((section) => (
            <section key={section.id} id={section.id} className="border-b border-line py-8 first:pt-0 last:border-0 last:pb-0">
              <h2 className="text-2xl leading-snug sm:text-[1.75rem]">{section.title}</h2>
              <div className="prose-simples mt-4">{section.content}</div>
            </section>
          ))}
        </article>
      </div>
    </>
  );
}
