import type { Metadata } from "next";
import { ListaDePresenca } from "@/components/painel/turma/lista-presenca";

export const metadata: Metadata = { title: "Lista de presença" };

export default async function PaginaListaDePresenca({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ListaDePresenca id={id} />;
}
