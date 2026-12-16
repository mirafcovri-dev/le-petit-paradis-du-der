"use client";

import "leaflet/dist/leaflet.css";
import { MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MAP_AREA } from "@/config/site";

/**
 * Carte interactive, chargée au clic : OpenStreetMap ne reçoit l'adresse IP du visiteur
 * que s'il demande la carte. On montre une zone, pas l'emplacement exact du logement.
 */
export function LocationMap() {
  const container = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");

  useEffect(() => {
    if (state !== "loading" || !container.current) return;
    let cancelled = false;
    const element = container.current;
    import("leaflet")
      .then(({ default: L }) => {
        if (cancelled) return;
        const center: [number, number] = [MAP_AREA.lat, MAP_AREA.lng];
        const token = (name: string) => getComputedStyle(element).getPropertyValue(name).trim();
        const map = L.map(element, { center, zoom: 13, scrollWheelZoom: false });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
        L.circle(center, { radius: MAP_AREA.radiusMeters, color: token("--color-forest"), weight: 2, fillColor: token("--color-wood"), fillOpacity: 0.28 })
          .addTo(map)
          .bindPopup("Presqu'île de Larzicourt. L'emplacement exact est communiqué avec la confirmation du séjour.");
        setState("ready");
      })
      .catch(() => !cancelled && setState("error"));
    return () => {
      cancelled = true;
    };
  }, [state]);

  return (
    <div className="relative isolate h-[19rem] overflow-hidden rounded-card border border-sand-deep bg-lake-soft sm:h-[25rem]">
      <div ref={container} className="absolute inset-0" role="region" aria-label="Carte de la presqu'île de Larzicourt" />
      {state !== "ready" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-lake-soft p-6 text-center">
          <MapPin aria-hidden className="size-8 text-lake" />
          <p className="max-w-sm">
            {state === "error" ? "La carte n'a pas pu être chargée." : "La carte vient d'OpenStreetMap, qui recevra votre adresse IP si vous l'affichez."}
          </p>
          <button type="button" onClick={() => setState("loading")} disabled={state === "loading"} className="btn btn-primary">
            {state === "loading" ? "Chargement…" : "Afficher la carte"}
          </button>
        </div>
      )}
    </div>
  );
}
