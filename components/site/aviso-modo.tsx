import { FlaskConical } from "lucide-react";
import type { ModoSistema } from "@/lib/api-types";

/** Faixa no topo quando o site está em demonstração (dados fictícios). */
export function AvisoModo({ modo }: { modo: ModoSistema }) {
  if (modo !== "demonstracao") return null;
  return (
    <div className="bg-accent-100 text-accent-700">
      <p className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-2 text-sm font-semibold sm:px-6">
        <FlaskConical className="size-4 shrink-0" aria-hidden />
        Ambiente de demonstração: os cursos e os participantes exibidos são fictícios.
      </p>
    </div>
  );
}
