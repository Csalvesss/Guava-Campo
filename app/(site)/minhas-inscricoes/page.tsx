import type { Metadata } from "next";
import { MinhasInscricoes } from "@/components/aluno/minhas-inscricoes";

export const metadata: Metadata = {
  title: "Minhas inscrições",
  description: "Veja suas inscrições nos cursos do SENAR-SP e baixe seus certificados. Não precisa de senha.",
  robots: { index: false },
};

export default function PaginaMinhasInscricoes() {
  return (
    <div className="px-4 py-8 sm:px-6 sm:py-12">
      <MinhasInscricoes />
    </div>
  );
}
