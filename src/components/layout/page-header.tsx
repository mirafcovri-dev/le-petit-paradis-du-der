import type { ReactNode } from "react";
import { Horizon } from "@/components/illustrations/scenes";

/** En-tête commun des pages : même composition partout, teintes de l'ambiance de la page. */
export function PageHeader({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="relative overflow-hidden bg-tint">
      <Horizon className="absolute inset-x-0 bottom-0 h-16 w-full text-tint-deep lg:h-24" />
      <div className="wrap relative grid gap-x-14 gap-y-4 pt-9 pb-24 lg:grid-cols-12 lg:pt-14 lg:pb-36">
        <h1 className="page-title lg:col-span-6">{title}</h1>
        <div className="reading lg:col-span-6 lg:pt-3">{children}</div>
      </div>
    </header>
  );
}
