import type { Metadata } from "next";
import { FormularioDeTurma } from "@/components/painel/formulario-turma";

export const metadata: Metadata = { title: "Nova turma" };

export default function PaginaNovaTurma() {
  return <FormularioDeTurma />;
}
