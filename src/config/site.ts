/** Informations fixes du logement. Les coordonnées et les tarifs se règlent dans /admin. */
export const SITE = {
  name: "Le petit Paradis du Der",
  title: "Location mobil-home au Lac du Der, à Larzicourt | Le petit Paradis du Der",
  description:
    "Nous louons notre mobil-home au PRL de la Forêt, à Larzicourt, près du Lac du Der. Trois chambres, six couchages, climatisation et terrasse en bois. Réservation directe auprès des propriétaires.",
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
  { href: "/galerie", label: "Photos" },
  { href: "/#disponibilites", label: "Dates et prix" },
  { href: "/lac-du-der", label: "Le Lac du Der" },
  { href: "/#infos-pratiques", label: "Infos pratiques" },
  { href: "/#a-propos", label: "À propos" },
  { href: "/#contact", label: "Contact" },
] as const;
