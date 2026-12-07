"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import {
  COOKIE_PREFERENCES_EVENT,
  readCookiePreferences,
  writeCookiePreferences,
  type CookiePreferences,
} from "@/lib/privacy";

async function updateAnalytics(enabled: boolean) {
  try {
    const { setAnalyticsEnabled } = await import("@/lib/firebase");
    await setAnalyticsEnabled(enabled);
  } catch {
    // A medição de audiência é opcional e nunca pode travar o site.
  }
}

export function CookieConsent() {
  const [preferences, setPreferences] = useState<CookiePreferences | null | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    let cancelled = false;

    function openPreferences() {
      const stored = readCookiePreferences();
      setAnalytics(stored?.analytics ?? false);
      setCustomizing(true);
      setOpen(true);
    }

    window.addEventListener(COOKIE_PREFERENCES_EVENT, openPreferences);
    queueMicrotask(() => {
      if (cancelled) return;
      const stored = readCookiePreferences();
      setPreferences(stored);
      setAnalytics(stored?.analytics ?? false);
      setOpen(!stored);
      if (stored?.analytics) void updateAnalytics(true);
    });

    return () => {
      cancelled = true;
      window.removeEventListener(COOKIE_PREFERENCES_EVENT, openPreferences);
    };
  }, []);

  function save(allowAnalytics: boolean) {
    const analyticsWasEnabled = preferences?.analytics === true;
    const next = writeCookiePreferences(allowAnalytics);
    setPreferences(next);
    setAnalytics(allowAnalytics);
    setOpen(false);
    setCustomizing(false);
    if (allowAnalytics) void updateAnalytics(true);
    else if (analyticsWasEnabled) void updateAnalytics(false);
  }

  if (preferences === undefined || !open) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[100] p-3 sm:p-5 print:hidden">
      <section
        role="dialog"
        aria-modal="false"
        aria-labelledby="cookie-titulo"
        aria-describedby="cookie-texto"
        className="mx-auto max-w-3xl rounded-[1.25rem] bg-white p-5 shadow-[var(--shadow-pop)] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="cookie-titulo" className="text-xl sm:text-2xl">
            {customizing ? "Preferências de cookies" : "Uso de cookies"}
          </h2>
          {preferences ? (
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="-mt-1 -mr-1 grid size-11 shrink-0 place-items-center rounded-xl text-ink-3 hover:bg-canvas hover:text-ink"
              aria-label="Fechar"
            >
              <X className="size-5" aria-hidden />
            </button>
          ) : null}
        </div>
        <p id="cookie-texto" className="mt-2 text-ink-2">
          Utilizamos cookies estritamente necessários ao funcionamento do site e, com o seu consentimento, cookies de
          medição de audiência (Google Analytics), que geram apenas estatísticas agregadas de navegação. Você pode alterar
          essa escolha a qualquer momento.{" "}
          <Link href="/politica-de-cookies" className="link">
            Política de Cookies
          </Link>
        </p>

        {customizing ? (
          <div className="mt-4 grid gap-2.5">
            <div className="rounded-2xl bg-canvas p-4">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <strong className="text-ink">Estritamente necessários</strong>
                <span className="status text-[0.9375rem] text-brand-700">Sempre ativos</span>
              </p>
              <p className="hint mt-1">
                Garantem o acesso às inscrições neste dispositivo, a autenticação da equipe do Sindicato e o registro das
                suas preferências. Não podem ser desativados.
              </p>
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-canvas p-4">
              <input
                type="checkbox"
                checked={analytics}
                onChange={(event) => setAnalytics(event.target.checked)}
                className="mt-0.5 size-6 shrink-0 accent-brand-600"
              />
              <span>
                <strong className="block text-ink">Medição de audiência</strong>
                <span className="hint block">
                  Google Analytics: estatísticas agregadas de visitas e páginas acessadas. Não utilizamos cookies de
                  publicidade.
                </span>
              </span>
            </label>
          </div>
        ) : null}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={() => save(customizing ? analytics : true)} className="btn btn-primary">
            {customizing ? "Salvar preferências" : "Aceitar todos"}
          </button>
          <button type="button" onClick={() => save(false)} className="btn btn-secondary">
            Somente necessários
          </button>
          {!customizing ? (
            <button type="button" onClick={() => setCustomizing(true)} className="btn btn-ghost">
              Personalizar
            </button>
          ) : null}
        </div>
      </section>
    </div>
  );
}
