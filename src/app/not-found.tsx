import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center px-4 text-center">
      <h1 className="section-title">Cette page n&apos;existe pas</h1>
      <p className="mt-4 text-lg">L&apos;adresse est peut-être incomplète, ou la page a été déplacée.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn btn-primary">Retour à l&apos;accueil</Link>
        <Link href="/reservation" className="btn btn-outline">Voir les disponibilités</Link>
      </div>
    </main>
  );
}
