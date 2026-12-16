import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WelcomeSheetView } from "@/components/booking/welcome-sheet";
import { PrintButton } from "@/components/ui/print-button";
import { SITE } from "@/config/site";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { getWelcomeSheet } from "@/services/welcome";

export const metadata: Metadata = { title: "Fiche d'accueil" };

export default async function WelcomeSheetPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const booking = await prisma.booking.findUnique({ where: { id }, include: { guest: true } });
  if (!booking || booking.status !== "CONFIRMED") notFound();
  return (
    <>
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href={`/admin/reservations/${id}`} className="link py-2">Retour à la réservation</Link>
        <div className="flex gap-2"><Link href="/admin/parametres#accueil" className="btn btn-outline">Modifier la fiche</Link><PrintButton label="Imprimer" /></div>
      </div>
      <article className="card p-6 sm:p-10">
        <p className="font-serif text-lg text-muted">{SITE.name}</p>
        <h1 className="section-title mb-2">Bienvenue {booking.guest.firstName} !</h1>
        <p className="mb-6 text-lg">Votre séjour du {formatDate(booking.arrival)} au {formatDate(booking.departure)}.</p>
        <WelcomeSheetView sheet={await getWelcomeSheet()} />
      </article>
    </>
  );
}
