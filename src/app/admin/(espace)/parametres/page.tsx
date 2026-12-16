import type { Metadata } from "next";
import { deleteDemo, saveContact, saveLegal, savePracticalInfo, saveStayRules, saveWelcome, updatePassword } from "@/app/admin/actions/settings";
import { ActionForm } from "@/components/admin/action-form";
import { Field, Notice, PageTitle, Panel, TextArea } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { decrypt } from "@/lib/security/crypto";
import { countDemoData } from "@/services/demo";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Paramètres" };

const v = (value: string | null) => value ?? "";

export default async function SettingsPage() {
  const user = await requireAdmin();
  const [s, demo] = await Promise.all([getSettings(), countDemoData()]);
  return (
    <>
      <PageTitle title="Paramètres" />
      {demo > 0 && (
        <div className="mb-6">
          <Notice tone="warning">
            <p className="mb-3"><strong>{demo} éléments de démonstration</strong> sont présents (réservations, blocages, stock…). Ils occupent des dates dans votre calendrier.</p>
            <ActionForm action={deleteDemo} submit="Supprimer les données de démonstration" variant="danger" small confirm="Supprimer toutes les réservations et données fictives ? Vos propres saisies et vos tarifs sont conservés." />
          </Notice>
        </div>
      )}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Panel title="Coordonnées">
          <ActionForm action={saveContact} submit="Enregistrer">
            <div className="space-y-5">
              <Field label="E-mail affiché sur le site" name="contactEmail" type="email" defaultValue={v(s.contactEmail)} />
              <Field label="Téléphone affiché sur le site" name="contactPhone" type="tel" defaultValue={v(s.contactPhone)} />
              <Field label="E-mail qui reçoit les demandes (privé)" name="ownerEmail" type="email" defaultValue={v(s.ownerEmail)} hint={env.smtp ? undefined : "L'envoi d'e-mails n'est pas encore configuré sur le serveur : aucun message ne partira."} />
            </div>
          </ActionForm>
        </Panel>
        <Panel title="Règles du séjour">
          {!s.stayTimesConfirmed && <div className="mb-5"><Notice tone="warning">Les heures d&apos;arrivée et de départ ci-dessous sont des valeurs par défaut. Le site ne les affiche pas encore. Vérifiez-les, puis enregistrez pour les publier.</Notice></div>}
          <ActionForm action={saveStayRules} submit="Enregistrer">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Arrivée à partir de" name="checkInTime" type="time" required defaultValue={s.checkInTime} />
              <Field label="Départ avant" name="checkOutTime" type="time" required defaultValue={s.checkOutTime} />
              <Field label="Voyageurs maximum" name="maxGuests" type="number" inputMode="numeric" min={1} max={6} required defaultValue={s.maxGuests} hint="Le logement compte 6 couchages." />
              <Field label="Délai pour répondre (heures)" name="holdHours" type="number" inputMode="numeric" min={1} max={168} required defaultValue={s.holdHours} hint="Les dates sont retenues pendant ce temps." />
              <Field label="Réservation ouverte sur (mois)" name="bookingHorizonMonths" type="number" inputMode="numeric" min={1} max={24} required defaultValue={s.bookingHorizonMonths} />
              <Field label="Conservation des coordonnées (mois)" name="retentionMonths" type="number" inputMode="numeric" min={1} max={60} required defaultValue={s.retentionMonths} hint="Comptés à partir du départ. Les coordonnées sont ensuite anonymisées." />
            </div>
          </ActionForm>
        </Panel>
        <Panel id="accueil" title="Fiche d'accueil" intro="Visible seulement par le voyageur confirmé, sur son lien personnel, quelques jours avant son arrivée. Les codes sont chiffrés.">
          <ActionForm action={saveWelcome} submit="Enregistrer la fiche">
            <div className="space-y-5">
              <TextArea label="Adresse exacte" name="welcomeAddress" maxLength={3000} defaultValue={v(s.welcomeAddress)} />
              <TextArea label="Consignes d'arrivée" name="welcomeArrival" maxLength={3000} rows={4} defaultValue={v(s.welcomeArrival)} />
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Nom du Wi-Fi" name="wifiName" maxLength={300} autoComplete="off" defaultValue={v(s.wifiName)} />
                <Field label="Code Wi-Fi" name="wifiPassword" maxLength={300} autoComplete="off" defaultValue={v(decrypt(s.wifiPasswordEncrypted))} />
                <Field label="Code de la boîte à clés" name="keyBoxCode" maxLength={300} autoComplete="off" defaultValue={v(decrypt(s.keyBoxCodeEncrypted))} />
                <Field label="Visible avant l'arrivée (jours)" name="welcomeVisibleDaysBefore" type="number" inputMode="numeric" min={0} max={30} required defaultValue={s.welcomeVisibleDaysBefore} />
              </div>
              <TextArea label="Règlement" name="welcomeRules" maxLength={3000} rows={4} defaultValue={v(s.welcomeRules)} />
              <TextArea label="Consignes de départ" name="welcomeDeparture" maxLength={3000} rows={4} defaultValue={v(s.welcomeDeparture)} />
              <TextArea label="Contacts utiles" name="welcomeContacts" maxLength={3000} defaultValue={v(s.welcomeContacts)} />
            </div>
          </ActionForm>
        </Panel>
        <div className="space-y-6">
          <Panel title="Infos pratiques du site" intro="Ces deux textes sont visibles par tous sur la page Infos pratiques. Laissez vide si vous préférez que les voyageurs vous posent la question.">
            <ActionForm action={savePracticalInfo} submit="Enregistrer">
              <div className="space-y-5">
                <TextArea label="Commerces à proximité" name="nearbyShops" maxLength={3000} rows={4} defaultValue={v(s.nearbyShops)} hint="Alimentation, boulangerie, pharmacie…" />
                <TextArea label="Stationnement" name="parkingInfo" maxLength={3000} defaultValue={v(s.parkingInfo)} />
              </div>
            </ActionForm>
          </Panel>
          <Panel title="Informations légales" intro="Elles complètent les mentions légales et les conditions du site.">
            <ActionForm action={saveLegal} submit="Enregistrer">
              <div className="space-y-5">
                <Field label="Nom de l'exploitant" name="legalName" maxLength={300} defaultValue={v(s.legalName)} />
                <Field label="Adresse de l'exploitant" name="legalAddress" maxLength={300} defaultValue={v(s.legalAddress)} />
                <Field label="Numéro d'enregistrement ou SIRET" name="legalRegistration" maxLength={300} defaultValue={v(s.legalRegistration)} />
                <TextArea label="Hébergeur du site (nom, adresse, téléphone)" name="hostingProvider" maxLength={3000} defaultValue={v(s.hostingProvider)} />
                <TextArea label="Médiateur de la consommation" name="mediatorInfo" maxLength={3000} defaultValue={v(s.mediatorInfo)} />
                <TextArea label="Conditions d'annulation" name="cancellationPolicy" maxLength={3000} rows={4} defaultValue={v(s.cancellationPolicy)} />
              </div>
            </ActionForm>
          </Panel>
          <Panel title="Mot de passe" intro={`Compte : ${user.email}`}>
            <ActionForm action={updatePassword} submit="Changer le mot de passe" resetOnSuccess>
              <div className="space-y-5">
                <Field label="Mot de passe actuel" name="current" type="password" autoComplete="current-password" required />
                <Field label="Nouveau mot de passe" name="next" type="password" autoComplete="new-password" required minLength={12} hint="12 caractères au minimum. Une phrase de plusieurs mots convient très bien." />
                <Field label="Nouveau mot de passe, encore une fois" name="confirm" type="password" autoComplete="new-password" required minLength={12} />
              </div>
            </ActionForm>
          </Panel>
        </div>
      </div>
    </>
  );
}
