/** Informations fixes du logement. Les coordonnées et les tarifs se règlent dans /admin. */
export const SITE = {
  name: "Le petit Paradis du Der",
  title: "Location mobil-home au Lac du Der, à Larzicourt | Le petit Paradis du Der",
  description:
    "Location de mobil-home au Lac du Der : 3 chambres, 6 personnes, climatisation et grande terrasse en bois, au cœur de la forêt sur la presqu'île de Larzicourt. Réservation directe, sans commission.",
  locality: "Larzicourt",
  postalCode: "51290",
  // Larzicourt est une commune de la Marne (source : geo.api.gouv.fr, code INSEE 51316).
  department: "Marne",
  region: "Grand Est",
  maxGuests: 6,
} as const;

/** Presqu'île de Larzicourt (source : Base Adresse Nationale). Zone, et non emplacement exact. */
export const MAP_AREA = { lat: 48.60513, lng: 4.71613, radiusMeters: 450 } as const;

export const NAV = [
  { href: "/", label: "Accueil" },
  { href: "/#mobil-home", label: "Le mobil-home" },
  { href: "/galerie", label: "Galerie" },
  { href: "/#equipements", label: "Équipements" },
  { href: "/lac-du-der", label: "Le Lac du Der" },
  { href: "/#disponibilites", label: "Disponibilités" },
  { href: "/#contact", label: "Contact" },
] as const;
