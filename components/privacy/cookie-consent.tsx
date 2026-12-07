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
    // A contagem de visitas é opcional e nunca pode travar o site.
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
            {customizing ? "Escolha os cookies" : "Cookies neste site"}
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
          Guardamos no seu aparelho só o necessário para o site funcionar. Se você deixar, também contamos as visitas, sem
          saber quem é você, para melhorar o site.{" "}
          <Link href="/politica-de-cookies" className="link">
            Saiba mais
          </Link>
        </p>

        {customizing ? (
          <div className="mt-4 grid gap-2.5">
            <div className="rounded-2xl bg-canvas p-4">
              <p className="flex flex-wrap items-baseline gap-x-3">
                <strong className="text-ink">Necessários</strong>
                <span className="status text-[0.9375rem] text-brand-700">Sempre ligados</span>
              </p>
              <p className="hint mt-1">Mantêm o acesso às suas inscrições e lembram a sua escolha.</p>
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-canvas p-4">
              <input
                type="checkbox"
                checked={analytics}
                onChange={(event) => setAnalytics(event.target.checked)}
                className="mt-0.5 size-6 shrink-0 accent-brand-600"
              />
              <span>
                <strong className="block text-ink">Contagem de visitas</strong>
                <span className="hint block">Conta as visitas de forma anônima, para melhorar o site.</span>
              </span>
            </label>
          </div>
        ) : null}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={() => save(customizing ? analytics : true)} className="btn btn-primary">
            {customizing ? "Salvar escolha" : "Aceitar"}
          </button>
          <button type="button" onClick={() => save(false)} className="btn btn-secondary">
            Só o necessário
          </button>
          {!customizing ? (
            <button type="button" onClick={() => setCustomizing(true)} className="btn btn-ghost">
              Escolher
            </button>
          ) : null}
        </div>
      </section>
    </div>
  );
}
