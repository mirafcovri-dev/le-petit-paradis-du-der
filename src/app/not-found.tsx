import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-4 text-center">
      <h1 className="section-title">Ce chemin ne mène nulle part</h1>
      <p className="mt-4 text-lg">La page n&apos;existe pas ou plus. Le mobil-home, lui, est toujours là.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-primary">Retour à l&apos;accueil</Link>
        <Link href="/reservation" className="btn btn-outline">Voir les disponibilités</Link>
      </div>
    </main>
  );
}
