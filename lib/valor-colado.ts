/**
 * Limpa um valor de configuração colado no Netlify. Ao copiar o bloco
 * firebaseConfig do console do Firebase, é comum virem junto as aspas e a
 * vírgula do fim da linha (por exemplo `"AIza…",`).
 */
export function valorColado(valor: string | undefined): string | undefined {
  const limpo = (valor ?? "")
    .trim()
    .replace(/,+$/, "")
    .trim()
    .replace(/^["'`]+|["'`]+$/g, "")
    .trim();
  return limpo || undefined;
}

/** O appId do Firebase tem o formato 1:123456789:web:abc123. */
export function appIdDoFirebase(valor: string | undefined): string | undefined {
  const limpo = valorColado(valor);
  return limpo && /^\d+:\d+:web:[0-9a-f]+$/i.test(limpo) ? limpo : undefined;
}
