import type { Metadata } from "next";
import { ListaDeAlunos } from "@/components/painel/alunos";

export const metadata: Metadata = { title: "Alunos" };

export default function PaginaDeAlunos() {
  return <ListaDeAlunos />;
}
