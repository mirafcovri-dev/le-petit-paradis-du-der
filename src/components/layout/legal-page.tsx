import type { ReactNode } from "react";

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="prose-page mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <h1 className="section-title mb-6">{title}</h1>
      {children}
    </article>
  );
}

/** Valeur saisie dans /admin/parametres, ou mention visible qu'elle manque encore. */
export function Configured({ value }: { value: string | null }) {
  return value ? <span className="whitespace-pre-wrap">{value}</span> : <mark className="rounded bg-amber-soft px-1.5 text-amber-ink">à compléter par les propriétaires</mark>;
}
