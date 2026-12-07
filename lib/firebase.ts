/**
 * Firebase no navegador: só a entrada da equipe (login Google) e a contagem de
 * visitas, quando a pessoa permite. Os dados ficam no servidor (APIs).
 *
 * Tudo é carregado sob demanda: quem só se inscreve num curso não baixa nada
 * do Firebase, a não ser que aceite a contagem de visitas.
 */

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import type { Auth } from "firebase/auth";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

/** Se as variáveis NEXT_PUBLIC_FIREBASE_* foram informadas no Netlify. */
export const firebaseConfigurado = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);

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
  if (!a || !config.measurementId) return null;
  const { getAnalytics, isSupported, setAnalyticsCollectionEnabled, setConsent } = await import("firebase/analytics");
  if (!(await isSupported())) return null;
  setConsent({ analytics_storage: enabled ? "granted" : "denied", ad_storage: "denied" });
  const analytics = getAnalytics(a);
  setAnalyticsCollectionEnabled(analytics, enabled);
  return analytics;
}
