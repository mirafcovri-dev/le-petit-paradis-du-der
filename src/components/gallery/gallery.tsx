"use client";

import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import { SmartImage } from "@/components/ui/smart-image";
import type { Photo } from "@/config/photos";

const SWIPE_DISTANCE = 48;

/** Galerie et visionneuse plein écran : flèches, balayage, croix, touche Échap. */
export function Gallery({ photos, layout }: { photos: Photo[]; layout: "mosaic" | "full" }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const current = photos[index];

  const open = (i: number) => {
    setIndex(i);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();
  const move = (step: number) => setIndex((i) => (i + step + photos.length) % photos.length);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") move(1);
    if (e.key === "ArrowLeft") move(-1);
  };
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0]!;
    touch.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchMove = (e: TouchEvent) => {
    if (touch.current) setDrag(e.touches[0]!.clientX - touch.current.x);
  };
  const onTouchEnd = () => {
    if (touch.current && Math.abs(drag) > SWIPE_DISTANCE) move(drag < 0 ? 1 : -1);
    touch.current = null;
    setDrag(0);
  };

  const thumb = (photo: Photo, i: number, className: string, sizes: string) => (
    <button
      key={photo.name}
      type="button"
      onClick={() => open(i)}
      aria-label={`Agrandir la photo : ${photo.caption}`}
      className={`group relative overflow-hidden rounded-card bg-sand ${className}`}
    >
      <SmartImage photo={photo} fill sizes={sizes} className="transition-transform duration-700 ease-(--ease-out-soft) group-hover:scale-[1.03]" />
    </button>
  );

  const round = "grid size-12 place-items-center rounded-full bg-black/45 text-white transition-colors hover:bg-black/70";

  return (
    <>
      {layout === "mosaic" ? (
        <>
          <div className="grid auto-rows-[8.5rem] grid-cols-2 gap-2 sm:auto-rows-[12rem] sm:gap-3 lg:auto-rows-[15rem] lg:grid-cols-4">
            {photos.slice(0, 5).map((photo, i) =>
              thumb(
                photo,
                i,
                ["col-span-2 row-span-2", "lg:col-span-2", "lg:row-span-1", "", "max-lg:col-span-2 max-lg:row-span-1 lg:hidden"][i]!,
                i === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 30vw, 50vw",
              ),
            )}
          </div>
          <button type="button" onClick={() => open(0)} className="btn btn-outline mt-6">
            <Expand aria-hidden className="size-4" />
            Voir toutes les photos ({photos.length})
          </button>
        </>
      ) : (
        <div className="gap-3 sm:columns-2 lg:columns-3">
          {photos.map((photo, i) => (
            <figure key={photo.name} className="mb-6 break-inside-avoid">
              <button type="button" onClick={() => open(i)} aria-label={`Agrandir la photo : ${photo.caption}`} className="block w-full overflow-hidden rounded-card bg-sand">
                <SmartImage photo={photo} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="h-auto w-full" priority={i === 0} />
              </button>
              <figcaption className="mt-2 text-muted">{photo.caption}</figcaption>
            </figure>
          ))}
        </div>
      )}

      <dialog ref={dialog} aria-label="Photos du mobil-home" onKeyDown={onKeyDown} className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#0d1613] text-white backdrop:bg-black">
        {current && (
          <div className="relative h-full touch-pan-y overflow-hidden" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd}>
            <div
              key={current.name}
              className="hero-in absolute inset-x-0 top-16 bottom-24"
              style={drag ? { transform: `translateX(${drag}px)`, animation: "none" } : undefined}
            >
              <SmartImage photo={current} fill sizes="100vw" className="object-contain!" />
            </div>
            <button type="button" autoFocus onClick={close} aria-label="Fermer les photos" className={`${round} absolute top-2 right-2 sm:top-4 sm:right-4`}>
              <X aria-hidden />
            </button>
            <button type="button" onClick={() => move(-1)} aria-label="Photo précédente" className={`${round} absolute top-1/2 left-2 -translate-y-1/2 sm:left-4`}>
              <ChevronLeft aria-hidden />
            </button>
            <button type="button" onClick={() => move(1)} aria-label="Photo suivante" className={`${round} absolute top-1/2 right-2 -translate-y-1/2 sm:right-4`}>
              <ChevronRight aria-hidden />
            </button>
            <p aria-live="polite" className="absolute inset-x-4 bottom-8 text-center">
              {current.caption}
              <span className="ml-3 text-white/70 tabular-nums">{index + 1} / {photos.length}</span>
            </p>
          </div>
        )}
      </dialog>
    </>
  );
}
