import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signIn } from "@/app/admin/actions/session";
import { ActionForm } from "@/components/admin/action-form";
import { Field } from "@/components/admin/ui";
import { SITE } from "@/config/site";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Connexion", robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/admin/dashboard");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <p className="font-serif text-lg text-muted">{SITE.name}</p>
      <h1 className="section-title mt-1 mb-7">Espace propriétaires</h1>
      <div className="card p-6 shadow-soft sm:p-8">
        <ActionForm action={signIn} submit="Se connecter">
          <div className="space-y-5">
            <Field label="Adresse e-mail" name="email" type="email" autoComplete="username" required />
            <Field label="Mot de passe" name="password" type="password" autoComplete="current-password" required />
          </div>
        </ActionForm>
      </div>
      <Link href="/" className="link mt-6 self-start py-2">Retour au site</Link>
    </main>
  );
}
