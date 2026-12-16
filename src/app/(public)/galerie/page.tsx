import type { Metadata } from "next";
import Link from "next/link";
import { PhotoFigure, PhotoViewer } from "@/components/gallery/photo-viewer";
import { GALLERY, GALLERY_GROUPS } from "@/config/photos";

export const metadata: Metadata = {
  title: "Photos du mobil-home",
  description: "Les photos de notre mobil-home à louer à Larzicourt, au Lac du Der : le salon, la cuisine, les trois chambres et la terrasse en bois.",
  alternates: { canonical: "/galerie" },
};

/** Trois photos en hauteur : la première garde toute la largeur sur téléphone, les deux autres se partagent la ligne. */
const ROW_OF_THREE = "max-sm:grid max-sm:grid-cols-2 max-sm:gap-3 max-sm:[&>*:first-child]:col-span-2";

export default function GalleryPage() {
  return (
    <div className="wrap pt-8 pb-12 lg:pt-12 lg:pb-16">
      <h1 className="section-title">Le mobil-home en photos</h1>
      <p className="reading mt-3">Les photos ont été prises sur place. Touchez-en une pour l&apos;agrandir.</p>
      <PhotoViewer photos={GALLERY}>
        {GALLERY_GROUPS.map(({ title, rows }, g) => (
          <section key={title} className="mt-8 lg:mt-10">
            <h2 className="mb-3 font-serif text-2xl text-forest">{title}</h2>
            <div className="space-y-5">
              {rows.map((row, r) => (
                <div key={row[0]!.name} className={`photo-row ${row.length === 3 ? ROW_OF_THREE : ""}`}>
                  {row.map((photo, i) => (
                    <PhotoFigure key={photo.name} photo={photo} priority={g === 0 && r === 0 && i === 0} sizes={row.length === 3 ? "(min-width: 640px) 33vw, 100vw" : "(min-width: 640px) 50vw, 100vw"} />
                  ))}
                </div>
              ))}
            </div>
          </section>
        ))}
      </PhotoViewer>
      <div className="mt-10 flex flex-wrap items-center gap-3">
        <Link href="/reservation" className="btn btn-primary">Choisir mes dates</Link>
        <Link href="/#equipements" className="btn btn-outline">Voir les équipements</Link>
      </div>
    </div>
  );
}
