import { GALLERY } from "@/config/photos";
import { MAP_AREA, SITE } from "@/config/site";
import { env } from "@/lib/env";

/** Schema.org : uniquement des faits vérifiables, sans note, avis ni prix. */
export function StructuredData() {
  const feature = (name: string) => ({ "@type": "LocationFeatureSpecification", name, value: true });
  const data = {
    "@context": "https://schema.org",
    "@type": "VacationRental",
    "@id": `${env.appUrl}/#logement`,
    identifier: "le-petit-paradis-du-der",
    name: SITE.name,
    description: SITE.description,
    url: env.appUrl,
    additionalType: "MobileHome",
    image: GALLERY.map((p) => `${env.appUrl}${p.src}`),
    address: { "@type": "PostalAddress", streetAddress: "PRL de la Forêt, presqu'île de Larzicourt", addressLocality: SITE.locality, postalCode: SITE.postalCode, addressRegion: SITE.region, addressCountry: "FR" },
    geo: { "@type": "GeoCoordinates", latitude: MAP_AREA.lat, longitude: MAP_AREA.lng },
    knowsLanguage: "fr",
    containsPlace: {
      "@type": "Accommodation",
      additionalType: "EntirePlace",
      occupancy: { "@type": "QuantitativeValue", value: SITE.maxGuests },
      numberOfBedrooms: 3,
      bed: [
        { "@type": "BedDetails", numberOfBeds: 1, typeOfBed: "Double" },
        { "@type": "BedDetails", numberOfBeds: 4, typeOfBed: "Single" },
      ],
      amenityFeature: ["ac", "heating", "kitchen", "tv", "outdoorSpace"].map(feature),
    },
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
