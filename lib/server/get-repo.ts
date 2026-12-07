import "server-only";
import { modoDoSistema } from "./config";
import { criarEstadoDemonstracao } from "./demo-seed";
import { FirestoreRepo } from "./firestore-repo";
import { MemoryRepo } from "./memory-repo";
import type { Repo } from "./repo";

type Globais = { __guavaRepo?: Repo; __guavaRepoTeste?: Repo };
const globais = globalThis as Globais;

/** Repositório do ambiente atual, ou null quando o sistema está desligado. */
export function obterRepo(): Repo | null {
  if (globais.__guavaRepoTeste) return globais.__guavaRepoTeste;
  const modo = modoDoSistema();
  if (modo === "desligado") return null;
  if (!globais.__guavaRepo) {
    globais.__guavaRepo =
      modo === "producao"
        ? new FirestoreRepo()
        : new MemoryRepo(criarEstadoDemonstracao(), () => criarEstadoDemonstracao());
  }
  return globais.__guavaRepo;
}

/** Só para testes automatizados. */
export function usarRepoDeTeste(repo: Repo | undefined) {
  globais.__guavaRepoTeste = repo;
}
