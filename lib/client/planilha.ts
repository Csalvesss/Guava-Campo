import { gerarCsv, type Celula } from "@/lib/planilha";
import { salvarArquivo } from "./http";

/** Baixa uma planilha CSV que abre direto no Excel. */
export function baixarPlanilha(nome: string, linhas: Celula[][]) {
  salvarArquivo(nome, new Blob([gerarCsv(linhas)], { type: "text/csv;charset=utf-8" }));
}
