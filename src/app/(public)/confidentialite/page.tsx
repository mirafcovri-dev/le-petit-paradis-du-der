import type { Metadata } from "next";
import Link from "next/link";
import { Configured, LegalPage } from "@/components/layout/legal-page";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Confidentialité et cookies", alternates: { canonical: "/confidentialite" } };

export default async function PrivacyPage() {
  const s = await getSettings();
  return (
    <LegalPage title="Confidentialité et cookies">
      <p>Responsable du traitement : <Configured value={s.legalName} /></p>
      <h2>Ce que nous recueillons, et pourquoi</h2>
      <ul>
        <li>Pour une demande de séjour : prénom, nom, e-mail, téléphone, dates, nombre de voyageurs et message facultatif. Ces données servent à préparer et à exécuter le contrat de location.</li>
        <li>Pour un message : votre nom, votre e-mail et votre message, pour vous répondre.</li>
        <li>Pour la sécurité : une empreinte temporaire de votre adresse IP limite les envois abusifs. Elle est supprimée en quelques heures au plus.</li>
      </ul>
      <p>Aucune donnée n&apos;est vendue ni utilisée pour de la publicité.</p>
      <h2>Qui peut les voir</h2>
      <p>Les propriétaires, l&apos;hébergeur du site et, s&apos;ils sont activés, le service d&apos;envoi d&apos;e-mails et Stripe pour le paiement. Le calendrier partagé avec Airbnb ne contient que des dates, sans nom ni coordonnées.</p>
      <h2>Combien de temps</h2>
      <ul>
        <li>Séjours : vos coordonnées sont anonymisées automatiquement {s.retentionMonths} mois après le départ. Les montants et les dates peuvent être gardés plus longtemps pour respecter les obligations comptables.</li>
        <li>Messages : effacés automatiquement après un an.</li>
      </ul>
      <h2>Vos droits</h2>
      <p>Vous pouvez demander l&apos;accès à vos données, leur correction, leur effacement, leur limitation ou leur portabilité, par le <Link href="/#contact">formulaire de contact</Link>. Vous pouvez aussi saisir la <a href="https://www.cnil.fr" target="_blank" rel="noopener">CNIL</a>.</p>
      <h2>Cookies et services externes</h2>
      <p>Le site ne dépose aucun cookie publicitaire ni de mesure d&apos;audience, d&apos;où l&apos;absence de bandeau. Un seul cookie existe, strictement nécessaire : il maintient la connexion des propriétaires à leur espace.</p>
      <p>La carte vient d&apos;OpenStreetMap. Elle ne se charge que si vous cliquez sur « Afficher la carte », et ce service reçoit alors votre adresse IP.</p>
    </LegalPage>
  );
}
