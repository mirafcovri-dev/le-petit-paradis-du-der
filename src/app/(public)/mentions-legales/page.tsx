import type { Metadata } from "next";
import Link from "next/link";
import { Configured, LegalPage } from "@/components/layout/legal-page";
import { SITE } from "@/config/site";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = { title: "Mentions légales", alternates: { canonical: "/mentions-legales" } };

export default async function LegalNoticePage() {
  const s = await getSettings();
  return (
    <LegalPage title="Mentions légales">
      <h2>Éditeur du site</h2>
      <p>Nom : <Configured value={s.legalName} /></p>
      <p>Adresse : <Configured value={s.legalAddress} /></p>
      <p>Numéro d&apos;enregistrement ou SIRET : <Configured value={s.legalRegistration} /></p>
      <p>Contact : <Configured value={[s.contactEmail, s.contactPhone].filter(Boolean).join(", ") || null} />, ou par le <Link href="/#contact">formulaire de contact</Link></p>
      <h2>Hébergement</h2>
      <p><Configured value={s.hostingProvider} /></p>
      <h2>Le logement</h2>
      <p>{SITE.name}, mobil-home IRM, PRL de la Forêt, presqu&apos;île de Larzicourt, {SITE.postalCode} {SITE.locality} ({SITE.department}).</p>
      <h2>Médiation</h2>
      <p>Si les propriétaires louent à titre professionnel, le médiateur compétent est : <Configured value={s.mediatorInfo} /></p>
      <h2>Crédits</h2>
      <p>Photos et illustration : propriétaires du logement. Sur la photo extérieure, des panneaux et une plaque d&apos;immatriculation ont été masqués. Carte : © contributeurs OpenStreetMap.</p>
    </LegalPage>
  );
}
