import type { Metadata } from "next";
import Link from "next/link";
import { PhotoFigure, PhotoViewer } from "@/components/gallery/photo-viewer";
import { PageHeader } from "@/components/layout/page-header";
import { GALLERY, GALLERY_GROUPS } from "@/config/photos";

export const metadata: Metadata = {
  title: "Photos du mobil-home",
  description: "Les photos de notre mobil-home à louer à Larzicourt, au Lac du Der : le salon, la cuisine, les trois chambres et la terrasse en bois.",
  alternates: { canonical: "/galerie" },
};

export default function GalleryPage() {
  return (
    <div data-ambiance="bois">
      <PageHeader title="Le mobil-home en photos">
        <p>Les photos ont été prises sur place. Touchez-en une pour l&apos;agrandir.</p>
      </PageHeader>
      <div className="wrap pb-12 lg:pb-16">
        <PhotoViewer photos={GALLERY}>
          {GALLERY_GROUPS.map(({ title, rows }, g) => (
            <section key={title} className="mt-8 lg:mt-10">
              <h2 className="mb-3 font-serif text-2xl text-forest">{title}</h2>
              <div className="space-y-5">
                {rows.map((row, r) => (
                  <div key={row[0]!.name} className={`photo-row ${row.length === 3 ? "photo-trio" : ""}`}>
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
          <Link href="/le-mobil-home#equipements" className="btn btn-outline">Voir les équipements</Link>
        </div>
      </div>
    </div>
  );
}
