import type { Metadata } from "next";
import { MinhasInscricoes } from "@/components/aluno/minhas-inscricoes";

export const metadata: Metadata = {
  title: "Minhas inscrições",
  description: "Consulte suas inscrições nos cursos do SENAR-SP e faça o download dos certificados.",
  robots: { index: false },
};

export default function PaginaMinhasInscricoes() {
  return (
    <div className="px-4 py-8 sm:px-6 sm:py-12">
      <MinhasInscricoes />
    </div>
  );
}
