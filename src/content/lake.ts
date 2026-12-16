/**
 * Textes sur le Lac du Der. Aucune distance ni durée n'est donnée : les infos pratiques
 * (horaires, tarifs, surveillance) renvoient à l'office de tourisme, qui les tient à jour.
 */
export interface LakeTopic {
  title: string;
  text: string;
  /** Le conseil pratique, en une phrase. */
  tip: string;
}

export const LAKE = {
  baignade: {
    title: "La baignade",
    text: "Six plages sont aménagées autour du lac, avec du sable et de l'herbe. L'eau reste peu profonde au bord, ce qui est pratique avec des enfants.",
    tip: "Les plages sont surveillées en été. Les dates changent chaque année, vérifiez-les avant de venir.",
  },
  velo: {
    title: "Le vélo",
    text: "Un itinéraire fait le tour du lac, sur les digues et le long des roseaux. Le parcours est presque plat.",
    tip: "Rien n'oblige à tout faire : partez d'une plage, roulez un moment et revenez par le même chemin.",
  },
  grues: {
    title: "Les grues cendrées",
    text: "Le lac est une grande étape de leur migration. Elles sont là de l'automne à la fin de l'hiver, et on les entend souvent avant de les voir.",
    tip: "Venez au lever du jour ou à la tombée de la nuit, avec des jumelles et des vêtements chauds. Restez à distance pour ne pas les déranger.",
  },
  foret: {
    title: "La forêt",
    text: "Le PRL est entouré d'arbres et la forêt borde une partie du lac. On y va l'été pour l'ombre, l'automne pour les couleurs.",
    tip: "Prévoyez de bonnes chaussures après la pluie.",
  },
  navigation: {
    title: "La navigation",
    text: "Voile, planche à voile, canoë, paddle ou bateau à moteur : chaque activité a sa zone sur le lac.",
    tip: "La plupart des loueurs et des clubs sont à la station nautique de Giffaumont-Champaubert.",
  },
  villages: {
    title: "Les villages",
    text: "Autour du lac, les maisons et les églises sont souvent à pans de bois. Outines et Châtillon-sur-Broué ont chacun la leur, sur la route des églises à pans de bois.",
    tip: "L'office de tourisme propose un plan de cette route.",
  },
} satisfies Record<string, LakeTopic>;
