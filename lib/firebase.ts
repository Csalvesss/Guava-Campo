/**
 * Firebase no navegador: só a entrada da equipe (login Google) e a contagem de
 * visitas, quando a pessoa permite. Os dados ficam no servidor (APIs).
 *
 * Tudo é carregado sob demanda: quem só se inscreve num curso não baixa nada
 * do Firebase, a não ser que aceite a contagem de visitas.
 */

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import type { Auth } from "firebase/auth";
import { appIdDoFirebase, valorColado } from "./valor-colado";

// Cada variável é lida pelo nome completo para o Next.js gravar o valor no código do navegador.
const config = {
  apiKey: valorColado(process.env.NEXT_PUBLIC_FIREBASE_API_KEY),
  authDomain: valorColado(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN),
  projectId: valorColado(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID),
  storageBucket: valorColado(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET),
  messagingSenderId: valorColado(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID),
  // Fora do formato do Firebase, o appId é ignorado: o login funciona sem ele.
  appId: appIdDoFirebase(process.env.NEXT_PUBLIC_FIREBASE_APP_ID),
  measurementId: valorColado(process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID),
};

/** Se as variáveis do login da equipe (NEXT_PUBLIC_FIREBASE_*) foram informadas no Netlify. */
export const firebaseConfigurado = Boolean(config.apiKey && config.authDomain && config.projectId);

function app(): FirebaseApp | null {
  if (!firebaseConfigurado || typeof window === "undefined") return null;
  return getApps().length ? getApp() : initializeApp(config);
}

/** Auth do Firebase para a equipe do sindicato, ou null quando não está configurado. */
export async function authDaEquipe(): Promise<Auth | null> {
  const a = app();
  if (!a) return null;
  const { getAuth } = await import("firebase/auth");
  return getAuth(a);
}

/** Liga ou desliga a contagem de visitas conforme a escolha de cookies. */
export async function setAnalyticsEnabled(enabled: boolean) {
  const a = app();
  if (!a || !config.measurementId || !config.appId) return null;
  const { getAnalytics, isSupported, setAnalyticsCollectionEnabled, setConsent } = await import("firebase/analytics");
  if (!(await isSupported())) return null;
  setConsent({ analytics_storage: enabled ? "granted" : "denied", ad_storage: "denied" });
  const analytics = getAnalytics(a);
  setAnalyticsCollectionEnabled(analytics, enabled);
  return analytics;
}
