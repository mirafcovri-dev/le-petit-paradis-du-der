"use client";

import { useState } from "react";

export function PayDepositButton({ token, label }: { token: string; label: string }) {
  const [state, setState] = useState<{ pending: boolean; error?: string }>({ pending: false });
  const pay = async () => {
    setState({ pending: true });
    try {
      const response = await fetch("/api/stripe/checkout", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) });
      const data = await response.json();
      if (response.ok) window.location.assign(data.url);
      else setState({ pending: false, error: data.message });
    } catch {
      setState({ pending: false, error: "Connexion impossible. Réessayez dans un instant." });
    }
  };
  return (
    <div>
      <button type="button" onClick={pay} disabled={state.pending} className="btn btn-primary">{state.pending ? "Ouverture du paiement…" : label}</button>
      {state.error && <p role="alert" className="mt-3 text-danger">{state.error}</p>}
    </div>
  );
}
