import type { Metadata } from "next";
import { DetalheDaTurma } from "@/components/painel/turma/detalhe";

export const metadata: Metadata = { title: "Turma" };

export default async function PaginaDaTurma({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aba?: string | string[] }>;
}) {
  const { id } = await params;
  const { aba } = await searchParams;
  const abaInicial = typeof aba === "string" ? aba : undefined;
  return <DetalheDaTurma key={`${id}-${abaInicial ?? ""}`} id={id} abaInicial={abaInicial} />;
}
