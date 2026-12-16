import type { Metadata } from "next";
import Link from "next/link";
import { Gallery } from "@/components/gallery/gallery";
import { GALLERY } from "@/config/photos";

export const metadata: Metadata = {
  title: "Photos du mobil-home",
  description: "Toutes les photos du mobil-home au Lac du Der : salon, cuisine équipée, trois chambres et grande terrasse en bois sous les arbres, à Larzicourt.",
  alternates: { canonical: "/galerie" },
};

export default function GalleryPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <h1 className="section-title">Photos du mobil-home</h1>
      <p className="mt-3 mb-9 text-lg text-muted">Touchez une photo pour l&apos;agrandir.</p>
      <Gallery photos={GALLERY} layout="full" />
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link href="/reservation" className="btn btn-primary">Réserver mon séjour</Link>
        <Link href="/#equipements" className="btn btn-outline">Voir les équipements</Link>
      </div>
    </div>
  );
}
