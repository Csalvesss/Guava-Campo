import type { Metadata } from "next";
import { EditarTurma } from "@/components/painel/formulario-turma";

export const metadata: Metadata = { title: "Editar turma" };

export default async function PaginaEditarTurma({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EditarTurma id={id} />;
}
