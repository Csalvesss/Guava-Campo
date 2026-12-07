"use client";

import { COOKIE_PREFERENCES_EVENT } from "@/lib/privacy";

export function CookieSettingsButton({ className = "text-left hover:text-white" }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(COOKIE_PREFERENCES_EVENT))} className={className}>
      Preferências de cookies
    </button>
  );
}
