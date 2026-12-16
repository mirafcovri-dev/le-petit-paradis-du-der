import type { Metadata } from "next";
import Link from "next/link";
import { closeIssue, createInspection, createIssue, createTemplateTask, deleteTemplateTask, saveLogistics, updateLinen } from "@/app/admin/actions/logistics";
import { ActionForm } from "@/components/admin/action-form";
import { TaskList } from "@/components/admin/task-list";
import { Check, DemoBadge, Field, PageTitle, Panel, TextArea } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatDateTime, today } from "@/lib/dates";
import { guestsLabel } from "@/lib/labels";
import { getLogisticsOverview } from "@/services/logistics";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Logistique" };

const PREPARATION = { TODO: "À préparer", IN_PROGRESS: "En préparation", READY: "Prêt" };
const PREPARATION_STYLE = { TODO: "bg-amber-soft text-amber-ink", IN_PROGRESS: "bg-lake-soft", READY: "bg-forest-soft text-forest-deep" };
const stock = { type: "number", inputMode: "numeric", min: 0, max: 999, required: true } as const;

export default async function LogisticsPage() {
  await requireAdmin();
  const [{ stays, template, linen, issues, inspections }, settings] = await Promise.all([getLogisticsOverview(), getSettings()]);
  return (
    <>
      <PageTitle title="Logistique" />
      <h2 className="mb-3 font-serif text-2xl text-forest-deep">Séjours à préparer</h2>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {stays.length === 0 && <p className="card p-6 text-muted">Aucun séjour confirmé à préparer.</p>}
        {stays.map((b) => b.logistics && (
          <article key={b.id} className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-sm font-semibold ${PREPARATION_STYLE[b.logistics.preparation]}`}>{PREPARATION[b.logistics.preparation]}</span>
              {b.isDemo && <DemoBadge />}
            </div>
            <h3 className="mt-2 text-lg font-semibold break-words">{b.guest.firstName} {b.guest.lastName}</h3>
            <p className="text-muted">{guestsLabel(b)}</p>
            <p className="mt-1">Arrivée le {formatDate(b.arrival)} à {b.logistics.arrivalTime ?? settings.checkInTime}</p>
            <p>Départ le {formatDate(b.departure)} à {b.logistics.departureTime ?? settings.checkOutTime}</p>
            <details className="mt-4 border-t border-sand-deep pt-3">
              <summary className="min-h-11 py-2 font-semibold">Liste de ménage et consignes</summary>
              <div className="mt-2">
                {b.logistics.tasks.length ? <TaskList tasks={b.logistics.tasks.map((t) => ({ id: t.id, label: t.label, done: Boolean(t.doneAt) }))} /> : <p className="text-muted">Aucune tâche pour ce séjour.</p>}
              </div>
              <ActionForm action={saveLogistics} hidden={{ id: b.logistics.id }} submit="Enregistrer" variant="outline" className="mt-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Heure d'arrivée" name="arrivalTime" type="time" defaultValue={b.logistics.arrivalTime ?? ""} />
                  <Field label="Heure de départ" name="departureTime" type="time" defaultValue={b.logistics.departureTime ?? ""} />
                  <label className="block sm:col-span-2">
                    <span className="label">Préparation</span>
                    <select key={b.logistics.preparation} name="preparation" defaultValue={b.logistics.preparation} className="field">
                      {Object.entries(PREPARATION).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                  </label>
                  <TextArea label="Consignes particulières" name="instructions" maxLength={1000} defaultValue={b.logistics.instructions ?? ""} className="sm:col-span-2" />
                </div>
              </ActionForm>
            </details>
            <Link href={`/admin/reservations/${b.id}/fiche`} className="btn btn-outline btn-sm mt-3">Fiche d&apos;accueil</Link>
          </article>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Panel id="problemes" title="Problèmes à régler">
          <ul className="mb-5 space-y-3">
            {issues.length === 0 && <li className="text-muted">Rien à signaler.</li>}
            {issues.map((i) => (
              <li key={i.id} className="rounded-xl bg-sand p-4">
                <p className="flex flex-wrap items-center gap-2 font-semibold break-words">{i.title}{i.isDemo && <DemoBadge />}</p>
                {i.description && <p className="whitespace-pre-wrap">{i.description}</p>}
                <p className="mb-3 text-sm text-muted">Signalé le {formatDateTime(i.createdAt)}</p>
                <ActionForm action={closeIssue} hidden={{ id: i.id }} submit="C'est réglé" variant="outline" small />
              </li>
            ))}
          </ul>
          <ActionForm action={createIssue} submit="Signaler un problème" resetOnSuccess>
            <div className="space-y-4">
              <Field label="Problème" name="title" required maxLength={150} placeholder="Exemple : ampoule de la terrasse grillée" />
              <TextArea label="Précisions (facultatif)" name="description" maxLength={1000} />
            </div>
          </ActionForm>
        </Panel>

        <Panel title="Linge et stock">
          <ul className="mb-5 space-y-3">
            {linen.length === 0 && <li className="text-muted">Aucun article enregistré.</li>}
            {linen.map((l) => (
              <li key={l.id} className="rounded-xl bg-sand p-4">
                <p className="mb-2 flex flex-wrap items-center gap-2 font-semibold">{l.label}{l.isDemo && <DemoBadge />}{l.quantity < l.minimum && <span className="rounded-full bg-danger-soft px-3 py-1 text-sm text-danger">Stock bas</span>}</p>
                <ActionForm action={updateLinen} hidden={{ id: l.id, label: l.label }} submit="Enregistrer" variant="outline" small>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="En stock" name="quantity" {...stock} defaultValue={l.quantity} />
                    <Field label="Minimum" name="minimum" {...stock} defaultValue={l.minimum} />
                  </div>
                </ActionForm>
              </li>
            ))}
          </ul>
          <ActionForm action={updateLinen} hidden={{ id: "" }} submit="Ajouter un article" resetOnSuccess>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Article" name="label" required maxLength={60} placeholder="Exemple : serviettes" className="col-span-2" />
              <Field label="En stock" name="quantity" {...stock} defaultValue={0} />
              <Field label="Minimum" name="minimum" {...stock} defaultValue={0} />
            </div>
          </ActionForm>
        </Panel>

        <Panel title="Liste de ménage type" intro="Elle est copiée dans chaque nouveau séjour confirmé.">
          <ul className="mb-5 divide-y divide-sand-deep">
            {template.length === 0 && <li className="text-muted">La liste est vide.</li>}
            {template.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0 break-words">{t.label}</span>
                <ActionForm action={deleteTemplateTask} hidden={{ id: t.id }} submit="Retirer" variant="outline" small confirm={`Retirer « ${t.label} » de la liste type ?`} />
              </li>
            ))}
          </ul>
          <ActionForm action={createTemplateTask} submit="Ajouter une tâche" resetOnSuccess><Field label="Nouvelle tâche" name="label" required maxLength={120} /></ActionForm>
        </Panel>

        <Panel title="États des lieux">
          <ul className="mb-5 space-y-3">
            {inspections.length === 0 && <li className="text-muted">Aucun état des lieux enregistré.</li>}
            {inspections.map((i) => (
              <li key={i.id} className="rounded-xl bg-sand p-4">
                <p className="font-semibold">{formatDate(i.inspectedOn)}, {i.equipmentOk ? "équipements en ordre" : <span className="text-danger">équipement manquant ou abîmé</span>}</p>
                {i.observations && <p className="whitespace-pre-wrap">{i.observations}</p>}
              </li>
            ))}
          </ul>
          <ActionForm action={createInspection} submit="Enregistrer l'état des lieux" resetOnSuccess>
            <div className="space-y-4">
              <Field label="Date" name="inspectedOn" type="date" required defaultValue={today()} />
              <label className="block">
                <span className="label">Séjour concerné</span>
                <select name="logisticsId" className="field">
                  <option value="">Aucun en particulier</option>
                  {stays.map((b) => b.logistics && <option key={b.id} value={b.logistics.id}>{b.guest.firstName} {b.guest.lastName}, {formatDate(b.arrival)}</option>)}
                </select>
              </label>
              <Check label="Équipements complets et en bon état" name="equipmentOk" defaultChecked />
              <TextArea label="Observations" name="observations" maxLength={2000} />
            </div>
          </ActionForm>
        </Panel>
      </div>
    </>
  );
}
