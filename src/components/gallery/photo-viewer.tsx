"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { createContext, use, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type TouchEvent } from "react";
import { useReveal } from "@/components/ui/reveal";
import { SmartImage } from "@/components/ui/smart-image";
import type { Photo } from "@/config/photos";

const SWIPE_DISTANCE = 48;

const OpenPhoto = createContext<(photo: Photo) => void>(() => {});

/** Visionneuse plein écran partagée par toutes les photos de la page : flèches, balayage, croix, touche Échap. */
export function PhotoViewer({ photos, children }: { photos: Photo[]; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const current = photos[index];

  const open = (photo: Photo) => {
    setIndex(Math.max(0, photos.findIndex((p) => p.name === photo.name)));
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

  const round = "grid size-12 place-items-center rounded-full bg-black/45 text-white transition-colors hover:bg-black/70";

  return (
    <OpenPhoto value={open}>
      {children}
      <dialog ref={dialog} aria-label="Photos du mobil-home" onKeyDown={onKeyDown} className="m-0 h-dvh max-h-none w-screen max-w-none bg-night text-white backdrop:bg-black">
        {current && (
          <div className="relative h-full touch-pan-y overflow-hidden" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd}>
            <div key={current.name} className="photo-in absolute inset-x-0 top-16 bottom-24" style={drag ? { transform: `translateX(${drag}px)`, animation: "none" } : undefined}>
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
    </OpenPhoto>
  );
}

interface FigureProps {
  photo: Photo;
  sizes: string;
  className?: string;
  priority?: boolean;
  captionClassName?: string;
}

/** Photo entière, dans ses proportions d'origine, avec sa légende. Un clic l'agrandit. */
export function PhotoFigure({ photo, sizes, className = "", priority = false, captionClassName = "" }: FigureProps) {
  const open = use(OpenPhoto);
  const figure = useReveal<HTMLElement>("photo");
  return (
    <figure ref={figure} className={className} style={{ "--ratio": photo.width / photo.height } as CSSProperties}>
      <button type="button" onClick={() => open(photo)} aria-label={`Agrandir la photo : ${photo.caption}`} className="block w-full overflow-hidden rounded-photo bg-sand">
        <SmartImage photo={photo} sizes={sizes} className="h-auto w-full" priority={priority} />
      </button>
      <figcaption className={`caption ${captionClassName}`}>{photo.caption}</figcaption>
    </figure>
  );
}
