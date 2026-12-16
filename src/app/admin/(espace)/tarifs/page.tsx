import type { Metadata } from "next";
import { deleteRateAction, saveFees, saveRateAction, setPricingValidated } from "@/app/admin/actions/settings";
import { ActionForm } from "@/components/admin/action-form";
import { Check, Field, Notice, PageTitle, Panel } from "@/components/admin/ui";
import type { SeasonalRate } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatDateShort, today } from "@/lib/dates";
import { plural } from "@/lib/labels";
import { centsToInput, formatCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Tarifs" };

const SEASON = { LOW: "Basse saison", MID: "Moyenne saison", HIGH: "Haute saison" };
const SEASON_STYLE = { LOW: "bg-lake-soft", MID: "bg-forest-soft text-forest-deep", HIGH: "bg-amber-soft text-amber-ink" };

function RateFields({ rate }: { rate?: SeasonalRate }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Nom de la période" name="label" required maxLength={60} defaultValue={rate?.label} placeholder="Exemple : Vacances d'été" />
      <label className="block">
        <span className="label">Saison</span>
        <select name="season" defaultValue={rate?.season ?? "MID"} className="field">
          {Object.entries(SEASON).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <Field label="Prix par nuit (€)" name="price" required inputMode="decimal" defaultValue={rate && centsToInput(rate.pricePerNightCents)} />
      <Field label="Séjour minimum (nuits)" name="minNights" type="number" inputMode="numeric" required min={1} max={30} defaultValue={rate?.minNights ?? 2} />
      <Field label="Première nuit" name="startDate" type="date" required defaultValue={rate?.startDate ?? today()} />
      <Field label="Dernière nuit (incluse)" name="endDate" type="date" required defaultValue={rate?.endDate} />
      <div className="sm:col-span-2"><Check label="Revient chaque année aux mêmes dates" name="recurring" defaultChecked={rate?.recurring ?? true} /></div>
    </div>
  );
}

export default async function RatesPage() {
  await requireAdmin();
  const [settings, rates] = await Promise.all([getSettings(), prisma.seasonalRate.findMany({ orderBy: { startDate: "asc" } })]);

  return (
    <>
      <PageTitle title="Tarifs" />
      <div className="mb-6">
        {settings.demoPricing ? (
          <Notice tone="warning">
            <p className="mb-3"><strong>Ces tarifs sont fictifs.</strong> Le site l&apos;indique aux visiteurs. Saisissez vos prix et vos frais ci-dessous, puis confirmez-les.</p>
            <ActionForm action={setPricingValidated} hidden={{ validated: "true" }} submit="Ce sont mes vrais tarifs" confirm="Le site n'indiquera plus que les tarifs sont fictifs. Avez-vous vérifié tous les prix, le ménage et la taxe de séjour ?" />
          </Notice>
        ) : (
          <Notice>
            <p className="mb-3">Vos tarifs sont publiés comme tarifs officiels. Une modification s&apos;applique aux nouvelles demandes, jamais aux réservations déjà enregistrées.</p>
            <ActionForm action={setPricingValidated} hidden={{ validated: "false" }} submit="Les signaler de nouveau comme fictifs" variant="outline" small confirm="Le site affichera de nouveau que les tarifs sont fictifs. Continuer ?" />
          </Notice>
        )}
      </div>

      <h2 className="mb-3 font-serif text-2xl text-forest-deep">Prix par période</h2>
      <p className="mb-4 max-w-2xl text-muted">Une nuit sans période tarifaire n&apos;est pas réservable. Une période propre à une année l&apos;emporte sur une période qui revient chaque année.</p>
      <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
        {rates.map((r) => {
          const format = r.recurring ? formatDateShort : formatDate;
          return (
            <details key={r.id} className="card group p-5">
              <summary className="list-none [&::-webkit-details-marker]:hidden">
                <span className="flex items-start justify-between gap-4">
                  <span>
                    <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${SEASON_STYLE[r.season]}`}>{SEASON[r.season]}</span>
                    <span className="mt-2 block text-lg font-semibold break-words">{r.label}</span>
                    <span className="block text-muted">Du {format(r.startDate)} au {format(r.endDate)}{r.recurring ? ", chaque année" : ""}</span>
                    <span className="block text-muted">{plural(r.minNights, "nuit")} minimum</span>
                  </span>
                  <span className="text-right">
                    <span className="block font-serif text-2xl whitespace-nowrap text-forest-deep">{formatCents(r.pricePerNightCents)}</span>
                    <span className="text-sm text-muted">par nuit</span>
                  </span>
                </span>
                <span className="btn btn-outline btn-sm mt-4"><span className="group-open:hidden">Modifier</span><span className="hidden group-open:inline">Fermer</span></span>
              </summary>
              <div className="mt-5 border-t border-sand-deep pt-5">
                <ActionForm action={saveRateAction} hidden={{ id: r.id }} submit="Enregistrer"><RateFields rate={r} /></ActionForm>
                <div className="mt-4">
                  <ActionForm action={deleteRateAction} hidden={{ id: r.id }} submit="Supprimer cette période" variant="danger" small confirm={`Supprimer la période « ${r.label} » ? Ses nuits ne seront plus réservables, sauf si une autre période les couvre.`} />
                </div>
              </div>
            </details>
          );
        })}
        {rates.length === 0 && <p className="card p-6 text-muted">Aucune période : le site n&apos;accepte aucune réservation pour le moment.</p>}
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Panel title="Ajouter une période">
          <ActionForm action={saveRateAction} hidden={{ id: "" }} submit="Ajouter la période" resetOnSuccess><RateFields /></ActionForm>
        </Panel>
        <Panel title="Frais et conditions">
          <ActionForm action={saveFees} submit="Enregistrer">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Forfait ménage (€)" name="cleaningFee" required inputMode="decimal" defaultValue={centsToInput(settings.cleaningFeeCents)} />
              <div className="self-center"><Check label="Ménage obligatoire" name="cleaningMandatory" defaultChecked={settings.cleaningMandatory} /></div>
              <Field label="Taxe de séjour (€)" name="touristTax" required inputMode="decimal" defaultValue={centsToInput(settings.touristTaxPerAdultCents)} hint="Par adulte et par nuit. Montant à demander à la mairie ou à l'intercommunalité." />
              <Field label="Acompte (%)" name="depositPercent" type="number" inputMode="numeric" required min={0} max={100} defaultValue={settings.depositPercent} />
              <Field label="Séjour minimum général (nuits)" name="minNights" type="number" inputMode="numeric" required min={1} max={30} defaultValue={settings.minNights} />
            </div>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
