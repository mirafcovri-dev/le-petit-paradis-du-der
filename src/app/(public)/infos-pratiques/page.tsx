import type { Metadata } from "next";
import Link from "next/link";
import { PracticalInfo } from "@/components/home/practical-info";
import { PageHeader } from "@/components/layout/page-header";
import { Reveal } from "@/components/ui/reveal";
import { getSettings } from "@/services/settings";

export const metadata: Metadata = {
  title: "Infos pratiques",
  description: "Accès, arrivée et départ, commerces et réservation : tout ce qu'il faut savoir avant un séjour dans notre mobil-home à Larzicourt, près du Lac du Der.",
  alternates: { canonical: "/infos-pratiques" },
};

export default async function PracticalInfoPage() {
  const settings = await getSettings();
  return (
    <div data-ambiance="terre">
      <PageHeader title="Infos pratiques">
        <p>L&apos;accès, l&apos;arrivée, les commerces : l&apos;essentiel pour préparer votre séjour.</p>
      </PageHeader>
      <PracticalInfo settings={settings} />
      <section className="wrap band grid gap-x-14 gap-y-10 md:grid-cols-2">
        <Reveal>
          <h2 className="section-title">Pour réserver</h2>
          <p className="reading mt-3">Vous choisissez vos dates et vous nous envoyez une demande, sans rien payer. Nous vous répondons nous-mêmes. Les règles sont dans les <Link href="/conditions" className="link">conditions de location</Link>.</p>
          <Link href="/reservation" className="btn btn-primary mt-6">Choisir mes dates</Link>
        </Reveal>
        <Reveal>
          <h2 className="section-title">Une autre question ?</h2>
          <p className="reading mt-3">Écrivez-nous avant de réserver, c&apos;est le plus simple. Nous vous dirons ce que nous savons sur le logement et la région.</p>
          <Link href="/#contact" className="btn btn-outline mt-6">Nous écrire</Link>
        </Reveal>
      </section>
    </div>
  );
}
