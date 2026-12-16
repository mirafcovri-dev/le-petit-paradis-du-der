import { Bike, Bird, Footprints, Sailboat, Sunset, Users, Waves, type LucideIcon } from "lucide-react";

/**
 * Textes sur le Lac du Der. Aucune distance ni durée n'est donnée : les infos pratiques
 * (horaires, tarifs, surveillance) renvoient à l'office de tourisme, qui les tient à jour.
 */
export interface LakeTopic {
  icon: LucideIcon;
  title: string;
  short: string;
  long: string;
}

export const LAKE_TOPICS: LakeTopic[] = [
  {
    icon: Waves,
    title: "Plages et baignade",
    short: "Des plages aménagées autour du lac, surveillées en été.",
    long: "Le lac compte six plages aménagées, dont l'accès à l'eau est surveillé en été. Sable, pelouses et eau peu profonde sur les bords en font un endroit agréable avec des enfants. Les dates de surveillance changent chaque année : vérifiez-les avant de venir.",
  },
  {
    icon: Bike,
    title: "Pistes cyclables",
    short: "Un itinéraire cyclable fait le tour du lac, sur les digues et entre les bois.",
    long: "Un itinéraire fait le tour complet du lac. Il suit les digues, longe les roselières et passe à côté des ports et des plages. Le relief est presque plat, ce qui convient aux familles. On peut aussi n'en faire qu'une partie et revenir par le même chemin.",
  },
  {
    icon: Sailboat,
    title: "Sports nautiques",
    short: "Voile, planche, canoë, paddle ou bateau à moteur, chacun dans sa zone.",
    long: "L'étendue du plan d'eau permet de faire cohabiter la voile, la planche à voile, le canoë, le paddle et le motonautisme, chacun dans une zone dédiée. La station nautique de Giffaumont-Champaubert regroupe une bonne partie des prestataires.",
  },
  {
    icon: Bird,
    title: "Grues cendrées",
    short: "De l'automne à la fin de l'hiver, des milliers de grues font halte ici.",
    long: "Le lac est l'une des grandes étapes françaises de la migration des grues cendrées. De l'automne à la fin de l'hiver, elles quittent le lac au lever du jour et y reviennent au crépuscule, par vols entiers et à grand bruit. Prenez des jumelles, des vêtements chauds, et restez à distance pour ne pas les déranger.",
  },
  {
    icon: Footprints,
    title: "Promenades en forêt",
    short: "Des chemins sous les chênes, à pied, dès la sortie du mobil-home.",
    long: "La forêt entoure le PRL et borde une partie des rives. Au printemps, les sous-bois fleurissent. En été, on y trouve l'ombre et la fraîcheur. En automne, la lumière y est superbe, et la balade du matin se fait souvent seul avec les oiseaux.",
  },
  {
    icon: Sunset,
    title: "Paysages du lac",
    short: "Digues, presqu'îles, vasières et couchers de soleil sur l'eau.",
    long: "Le niveau du lac varie au fil de l'année : il se remplit en hiver et au printemps, puis baisse en fin d'été et à l'automne, découvrant vasières et îlots. Le paysage n'est donc jamais tout à fait le même d'un séjour à l'autre. Autour, les villages du Der conservent des églises et des maisons à pans de bois.",
  },
  {
    icon: Users,
    title: "En famille",
    short: "Baignade, vélo, pique-nique et observation des oiseaux, sans programme chargé.",
    long: "Une matinée à vélo, un pique-nique sur la plage, une sortie sur l'eau, puis le dîner sur la terrasse : les journées se remplissent sans effort. L'office de tourisme du Lac du Der publie l'agenda des animations et les activités adaptées à chaque âge.",
  },
];
