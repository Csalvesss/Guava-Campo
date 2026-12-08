"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { DadosPainel, ModoSistema } from "@/lib/api-types";
import { apiEquipe, type Falha } from "@/lib/client/equipe";
import { authDaEquipe } from "@/lib/firebase";
import type { Aluno, Certificado, Inscricao, Turma } from "@/lib/types";

export type Sessao =
  | { fase: "verificando" }
  | { fase: "entrar" }
  | { fase: "sem-acesso"; email: string | null; mensagem: string }
  | { fase: "indisponivel"; mensagem: string }
  | { fase: "pronto"; email: string | null };

interface ValorPainel {
  modo: ModoSistema;
  sessao: Sessao;
  dados: DadosPainel | null;
  falhaAoCarregar: Falha | null;
  recarregar: () => Promise<void>;
  guardarTurma: (turma: Turma) => void;
  tirarTurma: (id: string) => void;
  guardarInscricao: (inscricao: Inscricao) => void;
  guardarAluno: (aluno: Aluno) => void;
  guardarCertificado: (certificado: Certificado) => void;
  entrar: () => Promise<string | null>;
  sair: () => Promise<void>;
}

const Contexto = createContext<ValorPainel | null>(null);

export function usePainel(): ValorPainel {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("usePainel fora do PainelProvider");
  return valor;
}

/** Dados já carregados (as telas só aparecem depois do carregamento). */
export function useDados(): DadosPainel {
  const { dados } = usePainel();
  if (!dados) throw new Error("useDados antes do carregamento");
  return dados;
}

/** "Hoje" do painel: o momento em que o servidor entregou os dados. */
export function useHoje(): Date {
  const { geradoEm } = useDados();
  return useMemo(() => new Date(geradoEm), [geradoEm]);
}

function trocar<T extends { id: string }>(lista: T[], item: T): T[] {
  const i = lista.findIndex((x) => x.id === item.id);
  if (i === -1) return [item, ...lista];
  const copia = lista.slice();
  copia[i] = item;
  return copia;
}

function sessaoInicial(modo: ModoSistema): Sessao {
  if (modo === "demonstracao") return { fase: "pronto", email: null };
  if (modo === "desligado") {
    return {
      fase: "indisponivel",
      mensagem: "O painel ainda não foi ligado ao banco de dados. Falta configurar as variáveis do Firebase no Netlify.",
    };
  }
  return { fase: "verificando" };
}

const MENSAGENS_LOGIN: Record<string, string> = {
  "auth/popup-blocked": "O navegador bloqueou a janela de login. Permita janelas (pop-ups) para este site e tente novamente.",
  "auth/unauthorized-domain":
    "Este endereço ainda não foi autorizado no Firebase (Authentication › Settings › Authorized domains).",
  "auth/network-request-failed": "Sem conexão com a internet. Verifique a conexão e tente novamente.",
  "auth/operation-not-allowed": "O login com Google ainda não foi ativado no Firebase (Authentication › Sign-in method).",
  "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
    "A chave do Firebase cadastrada no Netlify não é válida (variável NEXT_PUBLIC_FIREBASE_API_KEY).",
  "auth/invalid-api-key": "A chave do Firebase cadastrada no Netlify não é válida (variável NEXT_PUBLIC_FIREBASE_API_KEY).",
};

export function PainelProvider({ modo, children }: { modo: ModoSistema; children: ReactNode }) {
  const [sessao, setSessao] = useState<Sessao>(() => sessaoInicial(modo));
  const [dados, setDados] = useState<DadosPainel | null>(null);
  const [falhaAoCarregar, setFalhaAoCarregar] = useState<Falha | null>(null);

  const recarregar = useCallback(async () => {
    const r = await apiEquipe.dados();
    if (r.ok) {
      setDados(r.dados);
      setFalhaAoCarregar(null);
    } else {
      setFalhaAoCarregar(r);
    }
  }, []);

  // Demonstração: carrega direto, sem login.
  useEffect(() => {
    if (modo !== "demonstracao") return;
    let cancelado = false;
    void apiEquipe.dados().then((r) => {
      if (cancelado) return;
      if (r.ok) {
        setDados(r.dados);
        setFalhaAoCarregar(null);
      } else {
        setFalhaAoCarregar(r);
      }
    });
    return () => {
      cancelado = true;
    };
  }, [modo]);

  // Produção: acompanha o login Google e confere se o e-mail tem acesso.
  useEffect(() => {
    if (modo !== "producao") return;
    let cancelado = false;
    let pararDeOuvir: (() => void) | undefined;

    void (async () => {
      const auth = await authDaEquipe();
      if (cancelado) return;
      if (!auth) {
        setSessao({
          fase: "indisponivel",
          mensagem: "O login da equipe ainda não foi configurado (variáveis NEXT_PUBLIC_FIREBASE_* no Netlify).",
        });
        return;
      }
      const { onAuthStateChanged } = await import("firebase/auth");
      if (cancelado) return;
      pararDeOuvir = onAuthStateChanged(auth, (usuario) => {
        void (async () => {
          if (!usuario) {
            if (!cancelado) {
              setDados(null);
              setSessao({ fase: "entrar" });
            }
            return;
          }
          setSessao({ fase: "verificando" });
          const r = await apiEquipe.sessao();
          if (cancelado) return;
          if (r.ok && r.dados.autorizado) {
            setSessao({ fase: "pronto", email: r.dados.email });
            await recarregar();
          } else {
            setSessao({
              fase: "sem-acesso",
              email: usuario.email,
              mensagem: r.ok ? (r.dados.mensagem ?? "Este e-mail não tem acesso ao painel.") : r.mensagem,
            });
          }
        })();
      });
    })();

    return () => {
      cancelado = true;
      pararDeOuvir?.();
    };
  }, [modo, recarregar]);

  const entrar = useCallback(async (): Promise<string | null> => {
    const auth = await authDaEquipe();
    if (!auth) return "O login da equipe ainda não foi configurado.";
    const { GoogleAuthProvider, signInWithPopup } = await import("firebase/auth");
    const provedor = new GoogleAuthProvider();
    provedor.setCustomParameters({ prompt: "select_account" });
    try {
      await signInWithPopup(auth, provedor);
      return null;
    } catch (erro) {
      const codigo = (erro as { code?: string }).code ?? "";
      if (codigo === "auth/popup-closed-by-user" || codigo === "auth/cancelled-popup-request") return null;
      return MENSAGENS_LOGIN[codigo] ?? "Não foi possível entrar. Tente novamente.";
    }
  }, []);

  const sair = useCallback(async () => {
    const auth = await authDaEquipe();
    if (!auth) return;
    const { signOut } = await import("firebase/auth");
    await signOut(auth);
  }, []);

  const guardarTurma = useCallback((turma: Turma) => setDados((d) => (d ? { ...d, turmas: trocar(d.turmas, turma) } : d)), []);
  const tirarTurma = useCallback(
    (id: string) => setDados((d) => (d ? { ...d, turmas: d.turmas.filter((t) => t.id !== id) } : d)),
    [],
  );
  const guardarInscricao = useCallback(
    (inscricao: Inscricao) => setDados((d) => (d ? { ...d, inscricoes: trocar(d.inscricoes, inscricao) } : d)),
    [],
  );
  const guardarAluno = useCallback((aluno: Aluno) => setDados((d) => (d ? { ...d, alunos: trocar(d.alunos, aluno) } : d)), []);
  const guardarCertificado = useCallback(
    (certificado: Certificado) => setDados((d) => (d ? { ...d, certificados: trocar(d.certificados, certificado) } : d)),
    [],
  );

  const valor = useMemo<ValorPainel>(
    () => ({
      modo,
      sessao,
      dados,
      falhaAoCarregar,
      recarregar,
      guardarTurma,
      tirarTurma,
      guardarInscricao,
      guardarAluno,
      guardarCertificado,
      entrar,
      sair,
    }),
    [modo, sessao, dados, falhaAoCarregar, recarregar, guardarTurma, tirarTurma, guardarInscricao, guardarAluno, guardarCertificado, entrar, sair],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
