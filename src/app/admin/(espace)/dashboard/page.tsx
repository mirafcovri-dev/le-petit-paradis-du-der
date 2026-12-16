import type { Metadata } from "next";
import Link from "next/link";
import { markMessageRead } from "@/app/admin/actions/settings";
import { ActionForm } from "@/components/admin/action-form";
import { BookingCard } from "@/components/admin/booking-card";
import { Notice, PageTitle, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatDateTime } from "@/lib/dates";
import { plural } from "@/lib/labels";
import { formatCents } from "@/lib/money";
import { getDashboard } from "@/services/dashboard";

export const metadata: Metadata = { title: "Tableau de bord" };

export default async function DashboardPage() {
  const user = await requireAdmin();
  const d = await getDashboard();
  const sync = d.sources[0];
  const figures = [
    { label: "Séjours à venir", value: String(d.upcomingCount), note: d.demoUpcoming ? `confirmés, dont ${d.demoUpcoming} fictifs` : "confirmés" },
    { label: "Demandes en attente", value: String(d.pending.length), note: d.pending.length ? "à traiter" : "rien à traiter" },
    { label: "Revenus prévus", value: formatCents(d.revenueCents), note: d.demoRevenueCents ? `dont ${formatCents(d.demoRevenueCents)} fictifs (démonstration)` : "séjours confirmés à venir, hors Airbnb" },
    { label: "Occupation", value: `${d.occupancyPercent} %`, note: `sur les ${d.occupancyDays} prochains jours, demandes comprises${d.demoItems ? " (dont démonstration)" : ""}` },
  ];

  return (
    <>
      <PageTitle title={`Bonjour ${user.name}`}>
        <Link href="/admin/reservations/nouvelle" className="btn btn-primary max-sm:w-full">Ajouter une réservation</Link>
      </PageTitle>

      <div className="mb-6 space-y-3 empty:hidden">
        {d.conflicts.map(({ booking, event }) => (
          <Notice key={`${booking.id}-${event.id}`} tone="danger">
            <strong>Double réservation.</strong> {booking.guest.firstName} {booking.guest.lastName} ({formatDate(booking.arrival)} au {formatDate(booking.departure)}) chevauche une réservation {event.source.name}. <Link href={`/admin/reservations/${booking.id}`} className="underline">Voir la réservation</Link>
          </Notice>
        ))}
        {sync?.lastStatus === "ERROR" && <Notice tone="danger"><strong>La synchronisation Airbnb ne fonctionne plus.</strong> {sync.lastMessage} <Link href="/admin/synchronisation" className="underline">Vérifier</Link></Notice>}
        {d.failedEmails > 0 && <Notice tone="danger">E-mails non envoyés cette semaine à cause d&apos;une erreur : {d.failedEmails}. Le détail figure sur la fiche de chaque réservation.</Notice>}
        {d.issues > 0 && <Notice>À régler dans le logement : {plural(d.issues, "problème")}. <Link href="/admin/logistique#problemes" className="underline">Voir la liste</Link></Notice>}
      </div>

      <dl className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {figures.map((f) => (
          <div key={f.label} className="card flex flex-col p-4 sm:p-5">
            <dt className="text-muted">{f.label}</dt>
            <dd className="mt-1">
              <span className="font-serif text-2xl text-forest-deep sm:text-3xl">{f.value}</span>
              <span className="mt-1 block text-sm text-muted">{f.note}</span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Panel title="Demandes à traiter">
          <div className="space-y-3">{d.pending.length ? d.pending.map((b) => <BookingCard key={b.id} booking={b} />) : <p className="text-muted">Aucune demande en attente. Les nouvelles demandes apparaîtront ici.</p>}</div>
        </Panel>
        {(!sync || d.demoPricing || d.smtpMissing || d.ownerEmailMissing) && (
          <Panel title="Reste à configurer">
            <div className="space-y-3">
              {!sync && <Notice tone="warning">Airbnb n&apos;est pas encore connecté : ses réservations ne bloquent pas votre calendrier. <Link href="/admin/synchronisation" className="underline">Connecter Airbnb</Link></Notice>}
              {d.demoPricing && <Notice tone="warning">Le site affiche des tarifs de démonstration. <Link href="/admin/tarifs" className="underline">Saisir mes vrais tarifs</Link></Notice>}
              {d.smtpMissing && <Notice tone="warning">L&apos;envoi d&apos;e-mails n&apos;est pas configuré : aucun message ne part, ni vers vous, ni vers les voyageurs. Consultez cette page régulièrement.</Notice>}
              {!d.smtpMissing && d.ownerEmailMissing && <Notice tone="warning">Indiquez l&apos;adresse où recevoir les demandes. <Link href="/admin/parametres" className="underline">Ouvrir les paramètres</Link></Notice>}
            </div>
          </Panel>
        )}
        <div className="space-y-6">
          <Panel title="Prochaines arrivées">
            <div className="space-y-3">{d.arrivals.length ? d.arrivals.map((b) => <BookingCard key={b.id} booking={b} />) : <p className="text-muted">Aucune arrivée prévue.</p>}</div>
          </Panel>
          <Panel title="Prochains départs">
            <div className="space-y-3">{d.departures.length ? d.departures.map((b) => <BookingCard key={b.id} booking={b} />) : <p className="text-muted">{d.arrivals[0] ? `Personne sur place. Prochain départ le ${formatDate(d.arrivals[0].departure)}.` : "Aucun départ prévu."}</p>}</div>
          </Panel>
        </div>
        <Panel title="Messages reçus">
          {d.messages.length === 0 && <p className="text-muted">Aucun nouveau message.</p>}
          <ul className="divide-y divide-sand-deep">
            {d.messages.map((m) => (
              <li key={m.id} className="py-4 first:pt-0">
                <p className="font-semibold">{m.name}</p>
                <p className="text-sm text-muted">{formatDateTime(m.createdAt)}</p>
                <p className="my-2 break-words whitespace-pre-wrap">{m.message}</p>
                <div className="flex flex-wrap items-start gap-2">
                  <a href={`mailto:${encodeURIComponent(m.email)}`} className="btn btn-outline btn-sm">Répondre par e-mail</a>
                  <ActionForm action={markMessageRead} hidden={{ id: m.id }} submit="Classer" variant="outline" small />
                </div>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Synchronisation Airbnb">
          {sync ? (
            <p>{sync.lastSuccessAt ? `Dernière lecture réussie le ${formatDateTime(sync.lastSuccessAt)}. ${sync.lastStatus === "ERROR" ? "La dernière tentative a échoué." : sync.lastMessage ?? ""}` : "Aucune synchronisation réussie pour l'instant."}</p>
          ) : (
            <p className="text-muted">Non configurée. Aucune synchronisation n&apos;a encore eu lieu.</p>
          )}
          <Link href="/admin/synchronisation" className="btn btn-outline mt-4">Gérer la synchronisation</Link>
        </Panel>
      </div>
    </>
  );
}
