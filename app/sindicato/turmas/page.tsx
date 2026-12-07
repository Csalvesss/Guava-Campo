import type { Metadata } from "next";
import { ListaDeTurmas } from "@/components/painel/turmas";

export const metadata: Metadata = { title: "Turmas" };

export default function PaginaDeTurmas() {
  return <ListaDeTurmas />;
}
