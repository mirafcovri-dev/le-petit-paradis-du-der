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
  exterieur: define("exterieur", "Le mobil-home et sa terrasse, au milieu des arbres", "Mobil-home IRM et sa terrasse en bois entourés de grands arbres, à Larzicourt, au Lac du Der"),
  terrasse: define("terrasse", "La terrasse en bois", "Terrasse en bois surélevée avec un parasol, devant le mobil-home"),
  salon: define("salon", "Le coin salon", "Salon du mobil-home avec un canapé d'angle clair, une table basse en bois et une télévision"),
  canape: define("salon-canape", "Le salon, avec la cuisine au fond", "Canapé d'angle avec des coussins colorés, climatisation au mur et cuisine ouverte au fond"),
  television: define("salon-television", "La télévision et les étagères", "Grande télévision sur un meuble en bois, étagères et radiateur électrique dans le salon"),
  cuisine: define("cuisine", "La cuisine ouverte", "Cuisine du mobil-home avec plaques de cuisson, four, lave-vaisselle, bouilloire et plan de travail en bois"),
  parentale: define("chambre-parentale", "La chambre parentale", "Chambre parentale avec un lit double, une tête de lit capitonnée et deux appliques allumées"),
  jumelle1: define("chambre-deux-lits-1", "Une chambre à deux lits", "Chambre avec deux lits simples, plaids verts, liseuses et placard en hauteur"),
  jumelle2: define("chambre-deux-lits-2", "L'autre chambre à deux lits", "Deuxième chambre avec deux lits simples, plaids clairs, liseuses et placard en hauteur"),
} satisfies Record<string, Photo>;

/** Dessin, et non photo : toujours présenté comme un dessin. */
export const ILLUSTRATION = define("illustration", "Dessin du Petit Paradis du Der", "Dessin : un mobil-home avec une terrasse en bois et un lac au coucher du soleil, avec le nom Le petit Paradis du Der");

/** Ordre de la visite : on arrive, on entre, puis les chambres. Les rangées gardent chaque photo entière. */
export const GALLERY_GROUPS: { title: string; rows: Photo[][] }[] = [
  { title: "Dehors", rows: [[PHOTOS.exterieur, PHOTOS.terrasse]] },
  { title: "Le salon et la cuisine", rows: [[PHOTOS.salon, PHOTOS.canape], [PHOTOS.cuisine, PHOTOS.television]] },
  { title: "Les chambres", rows: [[PHOTOS.parentale, PHOTOS.jumelle1, PHOTOS.jumelle2]] },
];

export const GALLERY: Photo[] = GALLERY_GROUPS.flatMap((group) => group.rows.flat());
