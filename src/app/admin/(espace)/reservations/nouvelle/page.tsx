import type { Metadata } from "next";
import Link from "next/link";
import { addManualBooking } from "@/app/admin/actions/bookings";
import { ActionForm } from "@/components/admin/action-form";
import { Check, Field, PageTitle, Panel, TextArea } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { isIsoDate, today } from "@/lib/dates";
import { formatCents } from "@/lib/money";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Ajouter une réservation" };

export default async function NewBookingPage({ searchParams }: { searchParams: Promise<{ debut?: string }> }) {
  await requireAdmin();
  const [{ debut }, settings] = await Promise.all([searchParams, getSettings()]);
  return (
    <>
      <PageTitle title="Ajouter une réservation" />
      <Panel intro="Pour un séjour convenu par téléphone ou avec des habitués. Il est confirmé tout de suite et bloque le calendrier. Aucun e-mail n'est envoyé.">
        <ActionForm action={addManualBooking} submit="Enregistrer la réservation">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Arrivée" name="arrival" type="date" required min={today()} defaultValue={debut && isIsoDate(debut) ? debut : undefined} />
            <Field label="Départ" name="departure" type="date" required min={today()} />
            <Field label="Adultes" name="adults" type="number" inputMode="numeric" required min={1} max={settings.maxGuests} defaultValue={2} />
            <Field label="Enfants" name="children" type="number" inputMode="numeric" required min={0} max={settings.maxGuests - 1} defaultValue={0} />
            <Field label="Prénom" name="firstName" required maxLength={80} />
            <Field label="Nom" name="lastName" required maxLength={80} />
            <Field label="Téléphone (facultatif)" name="phone" type="tel" maxLength={30} />
            <Field label="E-mail (facultatif)" name="email" type="email" maxLength={254} />
            <Field label="Prix convenu pour l'hébergement (facultatif)" name="accommodationCents" inputMode="decimal" placeholder="Exemple : 350" hint="Laissez vide pour appliquer vos tarifs. Ménage et taxe de séjour s'ajoutent." />
            <div className="self-center"><Check label={`Ménage (${formatCents(settings.cleaningFeeCents)})`} name="withCleaning" defaultChecked={settings.cleaningMandatory} /></div>
            <TextArea label="Notes internes (facultatif)" name="internalNotes" maxLength={2000} className="sm:col-span-2" />
          </div>
        </ActionForm>
      </Panel>
      <Link href="/admin/reservations" className="link mt-5 inline-block py-2">Retour aux réservations</Link>
    </>
  );
}
