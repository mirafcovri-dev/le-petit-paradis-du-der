import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { addBlock, removeBlock } from "@/app/admin/actions/bookings";
import { ActionForm } from "@/components/admin/action-form";
import { DemoBadge, Field, PageTitle, Panel } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { addDays, formatDateLong, formatDateShort, isIsoDate, today } from "@/lib/dates";
import { getPlanning, type PlanningKind } from "@/services/planning";

export const metadata: Metadata = { title: "Planning" };

// La lettre double la couleur : l'information reste lisible sans distinguer les teintes.
const KINDS: Record<PlanningKind | "free", { label: string; letter: string; className: string }> = {
  direct: { label: "Réservation directe", letter: "R", className: "bg-forest text-white" },
  pending: { label: "Demande en attente", letter: "D", className: "bg-amber-soft text-amber-ink ring-2 ring-inset ring-amber" },
  airbnb: { label: "Airbnb", letter: "A", className: "bg-[#38687d] text-white" },
  blocked: { label: "Bloqué", letter: "B", className: "bg-sand-deep text-ink" },
  free: { label: "Libre", letter: "", className: "border border-sand-deep bg-paper" },
};

const monthFormat = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
const monthName = (month: string) => monthFormat.format(new Date(`${month}T00:00:00Z`));

export default async function PlanningPage({ searchParams }: { searchParams: Promise<{ mois?: string; debut?: string }> }) {
  await requireAdmin();
  const { mois, debut } = await searchParams;
  const now = today();
  const month = mois && isIsoDate(`${mois}-01`) && mois > "2020" && mois < "2100" ? `${mois}-01` : `${now.slice(0, 7)}-01`;
  const selected = debut && isIsoDate(debut) && debut >= now ? debut : undefined;
  const p = await getPlanning(month);
  const arrow = "grid size-12 place-items-center rounded-full border border-sand-deep bg-paper hover:bg-sand";

  return (
    <>
      <PageTitle title="Planning">
        <Link href={`/admin/reservations/nouvelle${selected ? `?debut=${selected}` : ""}`} className="btn btn-primary max-sm:w-full">Ajouter une réservation</Link>
      </PageTitle>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section aria-label="Calendrier du mois" className="card p-3 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <Link href={`?mois=${p.previous.slice(0, 7)}`} aria-label={`Mois précédent, ${monthName(p.previous)}`} scroll={false} className={arrow}><ChevronLeft aria-hidden /></Link>
            <h2 aria-live="polite" className="font-serif text-xl text-forest-deep first-letter:uppercase">{monthName(month)}</h2>
            <Link href={`?mois=${p.next.slice(0, 7)}`} aria-label={`Mois suivant, ${monthName(p.next)}`} scroll={false} className={arrow}><ChevronRight aria-hidden /></Link>
          </div>
          <div aria-hidden className="mb-1 grid grid-cols-7 text-center text-sm text-muted">
            {["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."].map((d) => <span key={d}>{d}</span>)}
          </div>
          <ol className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {p.days.map((day, i) => {
              const items = p.byNight.get(day) ?? [];
              const item = items[0];
              const kind = KINDS[item?.kind ?? "free"];
              const overlap = new Set(items.map((x) => x.kind)).size > 1;
              const href = item?.bookingId ? `/admin/reservations/${item.bookingId}` : item ? `#${item.id}` : day >= now ? `?mois=${month.slice(0, 7)}&debut=${day}#bloquer` : null;
              const label = `${formatDateLong(day)} : ${items.length ? items.map((x) => `${KINDS[x.kind].label}, ${x.title}`).join(" et ") : "libre"}`;
              const className = `flex h-14 flex-col items-center justify-center rounded-lg leading-tight sm:h-18 ${kind.className} ${day < now ? "opacity-55" : ""} ${day === now ? "outline-3 outline-offset-1 outline-amber" : ""} ${overlap ? "ring-3 ring-danger" : ""}`;
              const content = (
                <>
                  <span className="font-semibold tabular-nums">{Number(day.slice(8))}</span>
                  <span aria-hidden className="text-xs font-bold">{overlap ? items.map((x) => KINDS[x.kind].letter).join("+") : kind.letter}</span>
                </>
              );
              return (
                <li key={day} style={i === 0 ? { gridColumnStart: p.leadingBlanks + 1 } : undefined}>
                  {href ? <Link href={href} aria-label={label} title={label} className={className}>{content}</Link> : <span title={label} className={className}>{content}</span>}
                </li>
              );
            })}
          </ol>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[0.9375rem]">
            {Object.values(KINDS).map((k) => (
              <li key={k.label} className="flex items-center gap-2"><span aria-hidden className={`grid size-6 place-items-center rounded-md text-xs font-bold ${k.className}`}>{k.letter}</span>{k.label}</li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted">Chaque case représente la nuit qui commence ce jour-là. Touchez une réservation pour l&apos;ouvrir, ou un jour libre pour le bloquer.</p>
        </section>

        <div className="space-y-6">
          <Panel title="Ce mois-ci">
            {p.periods.length === 0 && <p className="text-muted">Aucune occupation ce mois-ci.</p>}
            <ul className="divide-y divide-sand-deep">
              {p.periods.map((x) => (
                <li key={x.id} id={x.id} className="scroll-mt-6 py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-sm font-semibold ${KINDS[x.kind].className}`}>{KINDS[x.kind].label}</span>
                    {x.isDemo && <DemoBadge />}
                  </div>
                  <p className="mt-2 font-semibold break-words">{x.title}</p>
                  <p className="text-muted">{x.kind === "blocked" ? `Du ${formatDateShort(x.start)} à la nuit du ${formatDateShort(addDays(x.end, -1))} incluse` : `Arrivée le ${formatDateShort(x.start)}, départ le ${formatDateShort(x.end)}`}</p>
                  {x.bookingId && <Link href={`/admin/reservations/${x.bookingId}`} className="btn btn-outline btn-sm mt-3">Ouvrir la réservation</Link>}
                  {x.blockId && <div className="mt-3"><ActionForm action={removeBlock} hidden={{ id: x.blockId }} submit="Supprimer le blocage" variant="outline" small confirm="Supprimer ce blocage ? Les dates seront de nouveau réservables." /></div>}
                </li>
              ))}
            </ul>
          </Panel>
          <Panel id="bloquer" title="Bloquer des dates" intro="Pour un séjour en famille ou des travaux.">
            <ActionForm key={selected} action={addBlock} submit="Bloquer ces dates" resetOnSuccess>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Première nuit bloquée" name="startDate" type="date" required min={now} defaultValue={selected} />
                <Field label="De nouveau libre le" name="endDate" type="date" required min={addDays(now, 1)} defaultValue={selected && addDays(selected, 1)} />
                <Field label="Motif (facultatif, privé)" name="reason" maxLength={120} placeholder="Exemple : séjour en famille" className="sm:col-span-2" />
              </div>
            </ActionForm>
          </Panel>
        </div>
      </div>
    </>
  );
}
