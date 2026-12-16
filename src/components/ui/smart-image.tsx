"use client";

import { ImageOff } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import type { Photo } from "@/config/photos";

interface Props {
  photo: Photo;
  sizes: string;
  className?: string;
  /** Remplit son conteneur (positionné en relatif). */
  fill?: boolean;
  priority?: boolean;
  quality?: 60 | 75;
}

/** Photo optimisée, avec un cadre de remplacement si le fichier manque. */
export function SmartImage({ photo, sizes, className = "", fill = false, priority = false, quality = 75 }: Props) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        role="img"
        aria-label={photo.alt}
        style={fill ? undefined : { aspectRatio: `${photo.width} / ${photo.height}` }}
        className={`flex flex-col items-center justify-center gap-2 bg-sand p-4 text-center text-sm text-muted ${fill ? "absolute inset-0" : "w-full"}`}
      >
        <ImageOff aria-hidden className="size-6" />
        Photo bientôt disponible
      </span>
    );
  }
  return (
    <Image
      src={photo.src}
      alt={photo.alt}
      sizes={sizes}
      quality={quality}
      {...(fill ? { fill: true } : { width: photo.width, height: photo.height })}
      placeholder="blur"
      blurDataURL={photo.blur}
      {...(priority ? { preload: true, fetchPriority: "high" as const } : {})}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
