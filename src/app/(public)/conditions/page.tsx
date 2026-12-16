import type { Metadata } from "next";
import { Configured, LegalPage } from "@/components/layout/legal-page";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Conditions de location", alternates: { canonical: "/conditions" } };

export default async function TermsPage() {
  const s = await getSettings();
  return (
    <LegalPage title="Conditions de location">
      <h2>Demande et confirmation</h2>
      <p>Envoyer le formulaire constitue une demande, pas une réservation ferme. Les dates sont gardées {s.holdHours} heures. Le séjour est réservé lorsque les propriétaires le confirment.</p>
      <h2>Prix</h2>
      <p>Le prix comprend l&apos;hébergement et, selon le choix affiché, le ménage de fin de séjour et la taxe de séjour. Le détail est présenté avant l&apos;envoi de la demande et figé à cet instant.</p>
      <h2>Acompte et solde</h2>
      <p>Un acompte de {s.depositPercent} % du total est demandé après la confirmation. Les propriétaires précisent le mode de règlement de l&apos;acompte et du solde.</p>
      <h2>Arrivée et départ</h2>
      <p>{s.stayTimesConfirmed ? `Arrivée à partir de ${s.checkInTime}, départ avant ${s.checkOutTime}.` : "Les heures d'arrivée et de départ sont convenues avec les propriétaires avant le séjour."}</p>
      <h2>Capacité</h2>
      <p>Le logement accueille {s.maxGuests} personnes au maximum, enfants compris.</p>
      <h2>Annulation</h2>
      <p><Configured value={s.cancellationPolicy} /></p>
      <h2>Droit de rétractation</h2>
      <p>Les locations saisonnières à dates déterminées ne bénéficient pas du délai légal de rétractation de quatorze jours (article L221-28 du Code de la consommation).</p>
    </LegalPage>
  );
}
