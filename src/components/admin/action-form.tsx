"use client";

import { startTransition, useActionState, useId, useRef, type FormEvent, type ReactNode } from "react";
import type { ActionState } from "@/lib/admin-action";

interface Props {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  submit: string;
  children?: ReactNode;
  hidden?: Record<string, string>;
  variant?: "primary" | "outline" | "danger";
  /** Question posée avant d'exécuter une action sensible. */
  confirm?: string;
  /** Vide le formulaire après un succès. */
  resetOnSuccess?: boolean;
  className?: string;
  small?: boolean;
}

/** Formulaire d'administration : garde la saisie en cas d'erreur et affiche un message clair. */
export function ActionForm({ action, submit, children, hidden = {}, variant = "primary", confirm, resetOnSuccess = false, className = "", small = false }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [state, dispatch, pending] = useActionState(async (previous: ActionState, data: FormData) => {
    const result = await action(previous, data);
    if (result?.ok && resetOnSuccess) form.current?.reset();
    return result;
  }, null);

  const send = () => {
    const data = new FormData(form.current!);
    startTransition(() => dispatch(data));
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (confirm) dialog.current?.showModal();
    else send();
  };
  const button = `btn btn-${variant} ${small ? "btn-sm" : ""}`;

  return (
    <form ref={form} onSubmit={onSubmit} className={className}>
      {Object.entries(hidden).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      {children}
      <button type="submit" disabled={pending} className={`${button} ${children ? "mt-5 max-sm:w-full" : ""}`}>{pending ? "Un instant…" : submit}</button>
      <p role="status" className={state ? `mt-3 rounded-xl px-4 py-3 ${state.ok ? "bg-forest-soft text-forest-deep" : "bg-danger-soft text-danger"}` : "sr-only"}>{state?.message}</p>
      {confirm && (
        <dialog ref={dialog} aria-labelledby={titleId} className="m-auto w-[min(92vw,28rem)] rounded-card bg-paper p-6 backdrop:bg-forest-deep/50">
          <p id={titleId} className="text-lg leading-relaxed">{confirm}</p>
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn btn-outline" onClick={() => dialog.current?.close()}>Retour</button>
            <button type="button" className={`btn btn-${variant === "outline" ? "primary" : variant}`} onClick={() => { dialog.current?.close(); send(); }}>{submit}</button>
          </div>
        </dialog>
      )}
    </form>
  );
}
