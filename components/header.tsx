"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/content/i18n";
import { Logo } from "./marks";

const OVERLAY = /^\/(fr|en)\/(medias\/[^/]+\/)?$/; // pages ouvertes par une image plein écran

/** Libellés du menu, fournis par le layout serveur (le dictionnaire complet ne part pas dans le JS client). */
export type HeaderLabels = {
  home: string;
  menu: string;
  close: string;
  skip: string;
  switchLang: string;
  switchLangShort: string;
};

export type HeaderItem = {
  label: string;
  to: string;
  /** false pour les pages lourdes : pas de préchargement automatique. */
  prefetch?: boolean;
};

export function Header({ lang, labels: d, items, homeHref }: { lang: Locale; labels: HeaderLabels; items: HeaderItem[]; homeHref: string }) {
  const pathname = usePathname() || `/${lang}/`;
  const path = pathname.replace(process.env.NEXT_PUBLIC_BASE_PATH || "", "") || "/";
  const overlayPage = OVERLAY.test(path);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuBtn.current?.focus();
      }
    };
    // Menu ouvert : le reste de la page devient inerte (ni focus ni lecteur d'écran)
    const behind = Array.from(document.querySelectorAll<HTMLElement>("#contenu, body > footer"));
    behind.forEach((el) => el.setAttribute("inert", ""));
    // Passage en affichage ordinateur : le menu mobile n'existe plus, on le ferme
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => {
      if (mq.matches) setOpen(false);
    };
    onMq();
    mq.addEventListener("change", onMq);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", k);
    menuRef.current?.querySelector<HTMLElement>("a[href]")?.focus();
    return () => {
      behind.forEach((el) => el.removeAttribute("inert"));
      mq.removeEventListener("change", onMq);
      document.body.style.overflow = "";
      window.removeEventListener("keydown", k);
    };
  }, [open]);

  const other: Locale = lang === "fr" ? "en" : "fr";
  const switchHref = path.replace(/^\/(fr|en)/, `/${other}`);
  const solid = scrolled || !overlayPage;
  const dark = !solid || open;
  const isActive = (to: string) => path.startsWith(to);

  const switchLink = (
    <Link href={switchHref} hrefLang={other} lang={other} className="inline-flex min-h-11 items-center opacity-75 transition-opacity hover:opacity-100">
      {d.switchLangShort}
      <span className="sr-only"> {d.switchLang}</span>
    </Link>
  );
  const current = (
    <span aria-hidden className="underline decoration-1 underline-offset-[0.3em]">
      {lang.toUpperCase()}
    </span>
  );

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,color] duration-500 ${
        open ? "bg-encre text-blanc" : solid ? "bg-blanc/92 text-encre shadow-[0_1px_0_rgba(20,27,45,.08)] backdrop-blur-md" : "bg-transparent text-blanc"
      } ${dark ? "dark-zone" : ""}`}
    >
      {/* Voile sous l'en-tête transparent : garde le menu blanc lisible sur les images claires */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-32 transition-opacity duration-500 ${!solid && !open ? "opacity-100" : "opacity-0"}`}
        style={{ background: "linear-gradient(180deg, rgba(20,27,45,.7) 0%, rgba(20,27,45,0) 100%)" }}
      />
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:bg-accent focus:px-4 focus:py-2 focus:text-blanc">
        {d.skip}
      </a>
      <div className="wrap flex h-[4.25rem] items-center justify-between gap-6 lg:h-20">
        <Link href={homeHref} className="text-[1.35rem] lg:text-[1.55rem]" aria-label={`VIRALL, ${d.home}`}>
          <Logo label="VIRALL" accent={dark ? "#8EA3EE" : "#3557D4"} />
        </Link>

        <nav aria-label={d.menu} className="hidden lg:block">
          <ul className="flex items-center gap-6 text-[0.9rem] font-medium xl:gap-8">
            {items.map((it) => (
              <li key={it.to}>
                <Link
                  href={it.to}
                  prefetch={it.prefetch === false ? false : undefined}
                  aria-current={isActive(it.to) ? "page" : undefined}
                  className={`link-underline py-1 ${isActive(it.to) ? "bg-[length:100%_1px]" : ""}`}
                >
                  {it.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {/* Langue : seule la langue cible est un lien ; la langue courante est un repère visuel */}
          <div className="hidden min-h-11 items-center px-1 text-[0.8125rem] font-semibold sm:inline-flex">
            {lang === "fr" ? current : switchLink}
            <span aria-hidden className="mx-2 opacity-40">/</span>
            {lang === "fr" ? switchLink : current}
          </div>
          <button
            ref={menuBtn}
            type="button"
            className="relative inline-flex h-11 w-11 items-center justify-center rounded-full lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">{open ? d.close : d.menu}</span>
            <span aria-hidden className={`absolute h-px w-6 bg-current transition-transform duration-500 ${open ? "rotate-45" : "-translate-y-[5px]"}`} />
            <span aria-hidden className={`absolute h-px w-6 bg-current transition-transform duration-500 ${open ? "-rotate-45" : "translate-y-[5px]"}`} />
          </button>
        </div>
      </div>

      <div
        ref={menuRef}
        id="menu-mobile"
        hidden={!open}
        className="fixed inset-x-0 bottom-0 top-[4.25rem] overflow-y-auto bg-encre text-blanc lg:hidden"
      >
        <nav aria-label={d.menu} className="wrap flex min-h-full flex-col justify-between pb-10 pt-8">
          <ul className="space-y-1">
            {[{ label: d.home, to: homeHref } as HeaderItem, ...items].map((it, i) => (
              <li key={it.to} style={{ animation: open ? `line-in .8s var(--ease-cine) ${i * 60}ms both` : undefined }}>
                <Link
                  href={it.to}
                  prefetch={it.prefetch === false ? false : undefined}
                  onClick={() => setOpen(false)}
                  className={`display flex items-baseline justify-between gap-4 py-2 text-[clamp(2.1rem,9vw,2.6rem)] transition-colors ${path === it.to ? "text-accent-clair" : "hover:text-blanc/80"}`}
                  aria-current={path === it.to ? "page" : undefined}
                >
                  {it.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href={switchHref} hrefLang={other} lang={other} className="kicker mt-10 inline-flex min-h-11 items-center text-blanc/80">
            {d.switchLang}
          </Link>
        </nav>
      </div>
    </header>
  );
}
