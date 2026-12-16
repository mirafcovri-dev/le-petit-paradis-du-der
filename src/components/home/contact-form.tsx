"use client";

import { useActionState } from "react";
import { sendContactMessage } from "@/app/(public)/actions";

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContactMessage, null);
  if (state?.ok) return <p role="status" className="rounded-card bg-forest-soft p-5 text-lg text-forest">{state.message}</p>;
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="label">Votre nom</label>
          <input id="contact-name" name="name" required maxLength={80} autoComplete="name" defaultValue={state?.values?.name} className="field" />
        </div>
        <div>
          <label htmlFor="contact-email" className="label">Votre e-mail</label>
          <input id="contact-email" name="email" type="email" required maxLength={254} autoComplete="email" defaultValue={state?.values?.email} className="field" />
        </div>
      </div>
      <div>
        <label htmlFor="contact-message" className="label">Votre message</label>
        <textarea id="contact-message" name="message" required minLength={10} maxLength={2000} rows={5} defaultValue={state?.values?.message} className="field" />
      </div>
      <div aria-hidden className="absolute -left-[9999px]">
        <label>Ne pas remplir<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {state && !state.ok && <p role="alert" className="text-danger">{state.message}</p>}
      <button disabled={pending} className="btn btn-primary">{pending ? "Envoi…" : "Envoyer le message"}</button>
      <p className="text-sm text-muted">Nous utilisons vos coordonnées seulement pour vous répondre. Elles sont effacées après un an.</p>
    </form>
  );
}
