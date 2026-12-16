"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { NAV, SITE } from "@/config/site";

export function SiteHeader() {
  const pathname = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const closeMenu = () => menu.current?.close();

  return (
    <>
      <a href="#contenu" className="btn btn-primary fixed left-3 top-3 z-50 -translate-y-24 focus:translate-y-0">
        Aller au contenu
      </a>
      <header style={{ viewTransitionName: "en-tete" }} className="no-print sticky inset-x-0 top-0 z-40 bg-linen shadow-[0_1px_0_var(--color-sand)]">
        <div className="wrap flex h-16 items-center justify-between gap-2 sm:gap-4 lg:h-18">
          <Link href="/" className="font-serif text-lg leading-tight text-forest min-[360px]:whitespace-nowrap min-[400px]:text-xl lg:text-2xl">
            {SITE.name}
          </Link>
          <nav aria-label="Navigation principale" className="hidden items-center gap-4 text-[0.9375rem] font-medium xl:flex 2xl:gap-6">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                className="py-2 whitespace-nowrap decoration-wood decoration-2 underline-offset-8 hover:underline aria-[current=page]:underline"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href="/reservation" className="btn btn-primary btn-sm max-sm:px-3.5">
              Réserver
            </Link>
            <button type="button" onClick={() => menu.current?.showModal()} aria-label="Ouvrir le menu" aria-haspopup="dialog" className="grid size-11 place-items-center rounded-lg xl:hidden">
              <Menu aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <dialog
        ref={menu}
        aria-label="Menu"
        onClick={(e) => e.target === e.currentTarget && closeMenu()}
        className="m-0 ml-auto h-dvh max-h-none w-full max-w-sm bg-linen p-5 backdrop:bg-forest-deep/50"
      >
        <div className="flex items-center justify-between">
          <span className="font-serif text-lg text-forest">{SITE.name}</span>
          <button type="button" onClick={closeMenu} aria-label="Fermer le menu" className="grid size-11 place-items-center rounded-lg">
            <X aria-hidden />
          </button>
        </div>
        <nav aria-label="Menu mobile" className="mt-6 flex flex-col">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} onClick={closeMenu} className="border-b border-sand-deep py-3.5 font-serif text-xl text-forest">
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href="/reservation" onClick={closeMenu} className="btn btn-primary mt-8 w-full">
          Réserver
        </Link>
      </dialog>
    </>
  );
}
