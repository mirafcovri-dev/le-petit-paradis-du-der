"use client";

import { CalendarDays, Euro, House, Inbox, Menu, RefreshCw, Settings, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { logout } from "@/app/admin/actions/session";
import { SITE } from "@/config/site";

const LINKS = [
  { href: "/admin/dashboard", label: "Tableau de bord", short: "Accueil", icon: House },
  { href: "/admin/planning", label: "Planning", short: "Planning", icon: CalendarDays },
  { href: "/admin/reservations", label: "Réservations", short: "Séjours", icon: Inbox },
  { href: "/admin/tarifs", label: "Tarifs", short: "Tarifs", icon: Euro },
  { href: "/admin/synchronisation", label: "Synchronisation Airbnb", short: "Airbnb", icon: RefreshCw },
  { href: "/admin/logistique", label: "Logistique", short: "Logistique", icon: Sparkles },
  { href: "/admin/parametres", label: "Paramètres", short: "Réglages", icon: Settings },
];

function Badge({ href, pending }: { href: string; pending: number }) {
  if (!href.endsWith("reservations") || pending === 0) return null;
  return <span aria-label={`${pending} en attente`} className="grid min-w-6 place-items-center rounded-full bg-amber px-1.5 text-sm font-bold text-ink">{pending}</span>;
}

export function AdminNav({ userName, pending }: { userName: string; pending: number }) {
  const pathname = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const active = (href: string) => (pathname.startsWith(href) ? "page" : undefined);
  const closeMenu = () => menu.current?.close();

  const list = (
    <ul className="space-y-1">
      {LINKS.map(({ href, label, icon: Icon }) => (
        <li key={href}>
          <Link href={href} onClick={closeMenu} aria-current={active(href)} className="flex min-h-12 items-center gap-3 rounded-xl px-3 font-medium hover:bg-sand aria-[current=page]:bg-forest aria-[current=page]:text-white">
            <Icon aria-hidden className="size-5" />
            <span className="flex-1">{label}</span>
            <Badge href={href} pending={pending} />
          </Link>
        </li>
      ))}
    </ul>
  );
  const footer = (
    <div className="mt-6 border-t border-sand-deep pt-4">
      <p className="px-3 text-sm text-muted">Connecté : {userName}</p>
      <Link href="/" className="mt-1 flex min-h-11 items-center px-3 underline-offset-4 hover:underline">Voir le site public</Link>
      <form action={logout}><button className="min-h-11 px-3 underline-offset-4 hover:underline">Se déconnecter</button></form>
    </div>
  );

  return (
    <>
      <aside className="no-print sticky top-0 hidden h-dvh w-68 shrink-0 flex-col overflow-y-auto border-r border-sand-deep bg-paper p-4 lg:flex">
        <p className="mb-6 px-3 pt-2 font-serif text-lg text-forest-deep">{SITE.name}</p>
        <nav aria-label="Administration">{list}</nav>
        <div className="mt-auto">{footer}</div>
      </aside>

      <nav aria-label="Administration" className="no-print fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-sand-deep bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden">
        {LINKS.slice(0, 4).map(({ href, short, icon: Icon }) => (
          <Link key={href} href={href} aria-current={active(href)} className="relative flex min-h-16 flex-col items-center justify-center gap-1 text-[0.8125rem] font-medium text-muted aria-[current=page]:text-forest aria-[current=page]:shadow-[inset_0_3px_0_var(--color-forest)]">
            <Icon aria-hidden className="size-5.5" />
            {short}
            <span className="absolute top-1 right-2"><Badge href={href} pending={pending} /></span>
          </Link>
        ))}
        <button type="button" onClick={() => menu.current?.showModal()} aria-haspopup="dialog" className="flex min-h-16 flex-col items-center justify-center gap-1 text-[0.8125rem] font-medium text-muted">
          <Menu aria-hidden className="size-5.5" />
          Menu
        </button>
      </nav>
      <dialog ref={menu} aria-label="Menu de l'administration" onClick={(e) => e.target === e.currentTarget && menu.current?.close()} className="mx-auto mt-auto mb-0 w-full max-w-none rounded-t-3xl bg-paper p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] backdrop:bg-forest-deep/50">
        <div className="mb-3 flex items-center justify-between">
          <p className="font-serif text-xl text-forest-deep">Menu</p>
          <button type="button" onClick={closeMenu} aria-label="Fermer le menu" className="grid size-11 place-items-center rounded-full hover:bg-sand"><X aria-hidden /></button>
        </div>
        {list}
        {footer}
      </dialog>
    </>
  );
}
