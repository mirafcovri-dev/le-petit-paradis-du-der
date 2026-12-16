import generated from "./photos.generated.json";

export type PhotoName = keyof typeof generated;
export interface Photo {
  name: PhotoName;
  src: string;
  width: number;
  height: number;
  blur: string;
  alt: string;
  caption: string;
}

const define = (name: PhotoName, caption: string, alt: string): Photo => ({ name, caption, alt, ...generated[name] });

export const PHOTOS = {
  exterieur: define("exterieur", "Le mobil-home au milieu des arbres", "Mobil-home IRM et sa terrasse en bois avec parasol, entourés de grands arbres, presqu'île de Larzicourt au Lac du Der"),
  terrasse: define("terrasse", "La grande terrasse en bois", "Grande terrasse en bois surélevée avec parasol devant le mobil-home, en lisière de forêt"),
  salon: define("salon", "Le salon et son canapé d'angle", "Salon lumineux du mobil-home avec grand canapé d'angle, table basse en bois et télévision"),
  canape: define("salon-canape", "Du canapé à la cuisine ouverte", "Canapé d'angle avec coussins colorés, climatisation réversible et cuisine ouverte au fond"),
  television: define("salon-television", "Le coin télévision", "Télévision grand écran, étagères en bois et chauffage électrique dans le salon"),
  cuisine: define("cuisine", "La cuisine équipée", "Cuisine équipée avec plaques de cuisson, four, lave-vaisselle, bouilloire et plan de travail en bois"),
  parentale: define("chambre-parentale", "La chambre parentale", "Chambre parentale avec grand lit double, tête de lit capitonnée et deux appliques"),
  jumelle1: define("chambre-deux-lits-1", "La chambre verte, deux lits simples", "Chambre avec deux lits simples, rangements en hauteur et liseuses individuelles"),
  jumelle2: define("chambre-deux-lits-2", "La chambre claire, deux lits simples", "Seconde chambre avec deux lits simples, plaids blancs, liseuses et rangements en hauteur"),
} satisfies Record<string, Photo>;

/** Dessin, et non photo : toujours présenté comme une illustration. */
export const ILLUSTRATION = define("illustration", "Illustration du Petit Paradis du Der", "Illustration : mobil-home avec terrasse en bois au bord d'un lac au coucher du soleil, avec le nom Le petit Paradis du Der");

export const GALLERY: Photo[] = [
  PHOTOS.exterieur, PHOTOS.salon, PHOTOS.parentale, PHOTOS.cuisine, PHOTOS.terrasse, PHOTOS.jumelle1, PHOTOS.canape, PHOTOS.jumelle2, PHOTOS.television,
];
