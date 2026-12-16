import {
  AirVent, Armchair, BedDouble, BedSingle, Coffee, CookingPot, Fence, Heater, Lamp, Microwave, Refrigerator, Sofa, Trees, Tv, Umbrella, Utensils, WashingMachine, CupSoda, Archive,
  type LucideIcon,
} from "lucide-react";
import { PHOTOS, type Photo } from "@/config/photos";

export interface Room {
  title: string;
  text: string;
  facts: string[];
  photos: [Photo, ...Photo[]];
}

/** Uniquement ce qui existe dans le logement : 1 lit double et 4 lits simples. */
export const ROOMS: Room[] = [
  {
    title: "Un salon où l'on se retrouve",
    text: "Le grand canapé d'angle accueille toute la famille autour de la table basse en bois. Le soir, on choisit un film sur le grand écran. La climatisation réversible garde la pièce fraîche en été, et le chauffage électrique prend le relais quand les soirées fraîchissent.",
    facts: ["Grand canapé d'angle", "Télévision grand écran", "Climatisation réversible", "Chauffage électrique"],
    photos: [PHOTOS.salon, PHOTOS.television],
  },
  {
    title: "Une vraie cuisine, ouverte sur le salon",
    text: "Plaques de cuisson, four, réfrigérateur-congélateur et lave-vaisselle : de quoi préparer de vrais repas, puis laisser la machine s'occuper du reste. La cafetière et la bouilloire attendent le petit-déjeuner.",
    facts: ["Four et plaques de cuisson", "Lave-vaisselle", "Réfrigérateur-congélateur", "Cafetière et bouilloire"],
    photos: [PHOTOS.cuisine, PHOTOS.canape],
  },
  {
    title: "La chambre parentale",
    text: "Un grand lit double, une tête de lit capitonnée et une lumière douce de chaque côté. Les rangements laissent de la place pour s'installer toute la semaine.",
    facts: ["Un grand lit double", "Chevets et rangements"],
    photos: [PHOTOS.parentale],
  },
  {
    title: "Deux chambres à deux lits",
    text: "Les enfants ou les amis ont chacun leur lit simple, leur liseuse et leur coin de rangement en hauteur. Les deux chambres sont séparées : chacun se couche à son heure.",
    facts: ["Deux lits simples par chambre", "Liseuses individuelles", "Rangements en hauteur"],
    photos: [PHOTOS.jumelle1, PHOTOS.jumelle2],
  },
  {
    title: "Une grande terrasse sous les arbres",
    text: "Surélevée et toute en bois, la terrasse devient vite la pièce principale. On y prend le café le matin, on y déjeune sous le parasol et on y reste le soir, avec la forêt pour voisine.",
    facts: ["Terrasse en bois surélevée", "Salon d'extérieur", "Parasol"],
    photos: [PHOTOS.terrasse],
  },
];

export const AMENITIES: { title: string; items: { icon: LucideIcon; label: string }[] }[] = [
  {
    title: "Chambres",
    items: [
      { icon: BedDouble, label: "1 lit double" },
      { icon: BedSingle, label: "4 lits simples" },
      { icon: Archive, label: "Rangements" },
      { icon: Lamp, label: "Liseuses" },
    ],
  },
  {
    title: "Confort",
    items: [
      { icon: AirVent, label: "Climatisation réversible" },
      { icon: Heater, label: "Chauffage électrique" },
      { icon: Tv, label: "Télévision grand écran" },
      { icon: Sofa, label: "Grand canapé d'angle" },
    ],
  },
  {
    title: "Cuisine",
    items: [
      { icon: Microwave, label: "Four" },
      { icon: CookingPot, label: "Plaques de cuisson" },
      { icon: WashingMachine, label: "Lave-vaisselle" },
      { icon: Refrigerator, label: "Réfrigérateur-congélateur" },
      { icon: Coffee, label: "Cafetière" },
      { icon: CupSoda, label: "Bouilloire" },
      { icon: Utensils, label: "Vaisselle" },
    ],
  },
  {
    title: "Extérieur",
    items: [
      { icon: Fence, label: "Terrasse surélevée en bois" },
      { icon: Armchair, label: "Salon d'extérieur" },
      { icon: Umbrella, label: "Parasol" },
      { icon: Trees, label: "Environnement arboré" },
    ],
  },
];
