"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <h1 className="section-title">La page n&apos;a pas pu s&apos;afficher</h1>
      <p className="mt-4 text-lg">Un problème est survenu de notre côté. Réessayez dans quelques instants.</p>
      <button type="button" onClick={reset} className="btn btn-primary mt-8">Réessayer</button>
    </main>
  );
}
