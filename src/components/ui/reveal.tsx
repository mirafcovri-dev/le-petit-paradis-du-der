"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Apparition douce d'un bloc quand on descend jusqu'à lui, une seule fois.
 * Le contenu est visible par défaut : il n'est masqué que s'il se trouve plus bas que l'écran,
 * et jamais si la personne a demandé moins d'animations ou si JavaScript ne tourne pas.
 */
export function useReveal<T extends HTMLElement>(start: "attente" | "photo" = "attente") {
  const ref = useRef<T>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    element.dataset.reveal = start;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        element.dataset.reveal = "visible";
        observer.disconnect();
      },
      // Marge haute très grande : un bloc dépassé d'un coup (ancre, touche Fin) compte aussi comme vu.
      { rootMargin: "1000000px 0px -7% 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      delete element.dataset.reveal;
    };
  }, [start]);
  return ref;
}

export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  return <div ref={useReveal<HTMLDivElement>()} className={className}>{children}</div>;
}
