/**
 * Textes sur le Lac du Der. Aucune distance ni durée n'est donnée : les infos pratiques
 * (horaires, tarifs, surveillance) renvoient à l'office de tourisme, qui les tient à jour.
 */
export interface LakeTopic {
  title: string;
  text: string;
}

export const LAKE_TOPICS: LakeTopic[] = [
  {
    title: "Se baigner",
    text: "Le lac compte six plages aménagées, surveillées en été. Il y a du sable, de l'herbe, et l'eau reste peu profonde au bord, ce qui est pratique avec des enfants. Les dates de surveillance changent d'une année à l'autre, vérifiez-les avant de venir.",
  },
  {
    title: "Faire le tour du lac à vélo",
    text: "Un itinéraire cyclable fait le tour complet. Il passe sur les digues, le long des roseaux, et devant les ports et les plages. Le parcours est presque plat. Rien n'oblige à tout faire : on peut partir d'une plage, rouler un moment et revenir par le même chemin.",
  },
  {
    title: "Naviguer",
    text: "On peut faire de la voile, de la planche à voile, du canoë, du paddle ou du bateau à moteur. Chaque activité a sa zone. La plupart des loueurs et des clubs se trouvent à la station nautique de Giffaumont-Champaubert.",
  },
  {
    title: "Voir passer les grues",
    text: "Le lac est une grande étape de la migration des grues cendrées. Elles sont là de l'automne à la fin de l'hiver. Le mieux est de venir au lever du jour, quand elles quittent le lac, ou à la tombée de la nuit, quand elles reviennent. Prenez des jumelles et des vêtements chauds, et restez à distance pour ne pas les déranger.",
  },
  {
    title: "Marcher en forêt",
    text: "Le PRL est entouré d'arbres et la forêt borde une partie du lac. C'est agréable en été pour l'ombre, et en automne pour les couleurs. Prévoyez de bonnes chaussures après la pluie.",
  },
  {
    title: "Regarder le lac changer",
    text: "Le niveau de l'eau n'est pas le même toute l'année. Le lac se remplit en hiver et au printemps, puis il baisse à la fin de l'été et en automne. On voit alors apparaître des bancs de vase et des îlots, où les oiseaux viennent se nourrir. Dans les villages autour, il y a aussi des églises et des maisons à pans de bois à visiter.",
  },
];
