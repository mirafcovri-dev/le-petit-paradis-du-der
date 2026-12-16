"use client";

import { useCallback, useEffect, useState } from "react";
import type { Quote } from "@/lib/pricing/quote";
import type { Guests } from "./guest-stepper";
import type { StayDates } from "./stay-calendar";

export type PublicQuote = Quote & { demoPricing: boolean };
type Result = { key: string; quote?: PublicQuote; error?: string };

/** Demande le prix officiel au serveur à chaque changement de dates, de voyageurs ou d'option. */
export function useQuote(dates: StayDates, guests: Guests, withCleaning: boolean) {
  const complete = dates.arrival !== null && dates.departure !== null;
  const [attempt, setAttempt] = useState(0);
  const body = JSON.stringify({ ...dates, ...guests, withCleaning });
  const key = `${attempt}:${body}`;
  const [result, setResult] = useState<Result>({ key: "" });

  useEffect(() => {
    if (!complete) return;
    const controller = new AbortController();
    fetch("/api/quote", { method: "POST", headers: { "content-type": "application/json" }, body, signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        setResult(response.ok ? { key, quote: data } : { key, error: data.message });
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ key, error: "Connexion impossible. Vérifiez votre réseau et réessayez." });
      });
    return () => controller.abort();
  }, [complete, body, key]);

  const current = complete && result.key === key;
  return {
    complete,
    loading: complete && !current,
    quote: current ? result.quote : undefined,
    error: current ? result.error : undefined,
    refresh: useCallback(() => setAttempt((n) => n + 1), []),
  };
}
