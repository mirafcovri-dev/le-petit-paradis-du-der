import type { Metadata } from "next";
import { disconnectSource, renewFeed, saveAirbnbUrl, saveSyncInterval, syncNow } from "@/app/admin/actions/settings";
import { ActionForm } from "@/components/admin/action-form";
import { CopyField } from "@/components/admin/copy-field";
import { Field, Notice, PageTitle, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/dates";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { feedUrl, getOrCreateFeed } from "@/services/ical-feed";
import { findConflicts } from "@/services/ical-sync";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Synchronisation Airbnb" };

const INTERVALS = [
  [15, "Toutes les 15 minutes"],
  [30, "Toutes les 30 minutes"],
  [60, "Toutes les heures"],
  [180, "Toutes les 3 heures"],
  [360, "Toutes les 6 heures"],
  [720, "Toutes les 12 heures"],
  [1440, "Une fois par jour"],
] as const;

export default async function SyncPage() {
  await requireAdmin();
  const [settings, source, feed, conflicts, logs] = await Promise.all([
    getSettings(),
    prisma.icalSource.findFirst({ where: { active: true, isDemo: false }, include: { _count: { select: { events: true } } } }),
    getOrCreateFeed(),
    findConflicts(),
    prisma.syncLog.findMany({ where: { source: { isDemo: false } }, orderBy: { createdAt: "desc" }, take: 15 }),
  ]);
  const local = /\/\/(localhost|127\.|\[::1\])/.test(env.appUrl);

  return (
    <>
      <PageTitle title="Synchronisation Airbnb" />
      <div className="mb-6 space-y-3">
        {conflicts.map(({ booking, event }) => (
          <Notice key={`${booking.id}-${event.id}`} tone="danger"><strong>Double réservation :</strong> {booking.guest.firstName} {booking.guest.lastName}, du {formatDate(booking.arrival)} au {formatDate(booking.departure)}, et une réservation {event.source.name}.</Notice>
        ))}
        <Notice>Les deux calendriers ne se mettent pas à jour instantanément. Airbnb relit le vôtre à son propre rythme, parfois après plusieurs heures. Si vous acceptez un séjour proche, fermez aussi les dates dans Airbnb.</Notice>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Panel title="1. D'Airbnb vers votre site" intro="Les nuits réservées sur Airbnb deviennent indisponibles ici.">
          {source ? (
            <div className="mb-6 rounded-xl bg-sand p-4">
              <p className="font-semibold">{source.lastStatus === "ERROR" ? "La dernière lecture a échoué" : source.lastSuccessAt ? "Calendrier connecté" : "Adresse enregistrée, jamais lue"}</p>
              <p>Dernière synchronisation réussie : {source.lastSuccessAt ? formatDateTime(source.lastSuccessAt) : "aucune"}</p>
              {source.lastMessage && <p className={source.lastStatus === "ERROR" ? "text-danger" : ""}>{source.lastMessage}</p>}
              <p>Périodes Airbnb enregistrées : {source._count.events}</p>
              <div className="mt-4 flex flex-wrap items-start gap-3">
                <ActionForm action={syncNow} hidden={{ id: source.id }} submit="Synchroniser maintenant" />
                <ActionForm action={disconnectSource} hidden={{ id: source.id }} submit="Déconnecter" variant="outline" confirm="Déconnecter Airbnb ? Ses réservations ne bloqueront plus votre calendrier." />
              </div>
            </div>
          ) : (
            <p className="mb-6 rounded-xl bg-amber-soft p-4 text-amber-ink">Airbnb n&apos;est pas connecté. Aucune synchronisation n&apos;a eu lieu.</p>
          )}
          <ActionForm action={saveAirbnbUrl} submit={source ? "Remplacer l'adresse" : "Connecter Airbnb"} resetOnSuccess>
            <Field label="Adresse du calendrier Airbnb" name="url" type="url" required autoComplete="off" placeholder="https://www.airbnb.fr/calendar/ical/…" hint="Dans Airbnb, ouvrez les réglages de disponibilité du calendrier, choisissez de connecter un autre site web, puis copiez le lien proposé. Il est chiffré et n'est plus jamais affiché ici." />
          </ActionForm>
        </Panel>

        <Panel title="2. De votre site vers Airbnb" intro="Airbnb ferme les nuits réservées ou bloquées ici. Cette adresse ne contient que des dates, aucun nom.">
          {local && <div className="mb-4"><Notice tone="warning">Le site tourne sur cet ordinateur : Airbnb ne pourra lire cette adresse qu&apos;une fois le site en ligne.</Notice></div>}
          <CopyField value={feedUrl(feed.nonce)} label="Adresse à coller dans Airbnb" />
          <p className="mt-3 text-sm text-muted">Collez-la dans Airbnb, au même endroit. {feed.lastReadAt ? `Dernière lecture de cette adresse : ${formatDateTime(feed.lastReadAt)}.` : "Cette adresse n'a encore jamais été lue."}</p>
          <details className="mt-5 border-t border-sand-deep pt-4">
            <summary className="min-h-11 py-2 font-semibold">Cette adresse a été partagée par erreur ?</summary>
            <p className="my-3 text-muted">Créez-en une nouvelle. L&apos;ancienne cessera de fonctionner et il faudra coller la nouvelle dans Airbnb.</p>
            <ActionForm action={renewFeed} submit="Créer une nouvelle adresse" variant="danger" small confirm="L'adresse actuelle cessera immédiatement de fonctionner dans Airbnb. Continuer ?" />
          </details>
        </Panel>

        <Panel title="Fréquence">
          <ActionForm action={saveSyncInterval} submit="Enregistrer" variant="outline">
            <label className="block">
              <span className="label">Lire le calendrier Airbnb</span>
              <select name="syncIntervalMinutes" defaultValue={settings.syncIntervalMinutes} className="field">
                {!INTERVALS.some(([v]) => v === settings.syncIntervalMinutes) && <option value={settings.syncIntervalMinutes}>Toutes les {settings.syncIntervalMinutes} minutes</option>}
                {INTERVALS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </ActionForm>
        </Panel>

        <Panel title="Historique">
          {logs.length === 0 && <p className="text-muted">Aucune synchronisation exécutée pour l&apos;instant.</p>}
          <ul className="divide-y divide-sand-deep">
            {logs.map((l) => (
              <li key={l.id} className="py-3 first:pt-0">
                <p className="font-semibold">{l.status === "ERROR" ? <span className="text-danger">Échec</span> : "Réussie"} <span className="font-normal text-muted">{formatDateTime(l.createdAt)}, {l.trigger}</span></p>
                <p className="text-[0.9375rem]">{l.message}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
