import type { Metadata } from "next";
import { ListaDeInscricoes } from "@/components/painel/inscricoes";

export const metadata: Metadata = { title: "Inscrições" };

export default async function PaginaDeInscricoes({ searchParams }: { searchParams: Promise<{ aba?: string | string[] }> }) {
  const { aba } = await searchParams;
  const abaInicial = typeof aba === "string" ? aba : undefined;
  return <ListaDeInscricoes key={abaInicial ?? ""} abaInicial={abaInicial} />;
}
