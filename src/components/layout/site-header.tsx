"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NAV, SITE } from "@/config/site";

export function SiteHeader() {
  const pathname = usePathname();
  const overHero = pathname === "/";
  const sentinel = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!sentinel.current) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry!.isIntersecting));
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, []);

  const transparent = overHero && !scrolled;
  const closeMenu = () => menu.current?.close();

  return (
    <>
      <div ref={sentinel} aria-hidden className="absolute top-0 h-12 w-px" />
      <a href="#contenu" className="btn btn-primary fixed left-3 top-3 z-50 -translate-y-24 focus:translate-y-0">
        Aller au contenu
      </a>
      <header
        className={`no-print inset-x-0 top-0 z-40 transition-colors duration-300 ${overHero ? "fixed" : "sticky"} ${transparent ? "bg-linear-to-b from-forest-deep/75 to-transparent text-white" : "border-b border-sand-deep/70 bg-linen/95 text-ink backdrop-blur-sm"}`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:h-20">
          <Link href="/" className="font-serif text-base leading-tight min-[360px]:whitespace-nowrap min-[400px]:text-lg lg:text-xl">
            {SITE.name}
          </Link>
          <nav aria-label="Navigation principale" className="hidden items-center gap-4 text-[0.9375rem] font-medium xl:flex 2xl:gap-6">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                className="py-2 whitespace-nowrap underline-offset-8 hover:underline aria-[current=page]:underline"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href="/reservation" className={`btn btn-sm max-sm:px-3.5 ${transparent ? "btn-light" : "btn-primary"}`}>
              <span className="sm:hidden">Réserver</span>
              <span className="hidden sm:inline">Réserver mon séjour</span>
            </Link>
            <button type="button" onClick={() => menu.current?.showModal()} aria-label="Ouvrir le menu" aria-haspopup="dialog" className="grid size-11 place-items-center rounded-full xl:hidden">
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
          <span className="font-serif text-lg text-forest-deep">{SITE.name}</span>
          <button type="button" onClick={closeMenu} aria-label="Fermer le menu" className="grid size-11 place-items-center rounded-full">
            <X aria-hidden />
          </button>
        </div>
        <nav aria-label="Menu mobile" className="mt-6 flex flex-col">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} onClick={closeMenu} className="border-b border-sand-deep py-4 font-serif text-xl text-forest-deep">
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href="/reservation" onClick={closeMenu} className="btn btn-primary mt-8 w-full">
          Réserver mon séjour
        </Link>
      </dialog>
    </>
  );
}
