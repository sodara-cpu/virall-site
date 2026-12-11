import type { Metadata } from "next";
import { imageInfo } from "@/content/images";
import { locales, type Locale } from "@/content/i18n";
import { SITE_URL } from "./paths";

const OG_LOCALE: Record<Locale, string> = { fr: "fr_FR", en: "en_GB" };
const DESCRIPTION_MAX = 155;

/**
 * Description courte pour les moteurs et les aperçus (environ 155 caractères) : coupe de préférence à la fin
 * d'une phrase, sinon à la fin d'un mot suivie de « … ». Une description déjà courte est rendue telle quelle.
 */
export function shortDescription(text: string, max = DESCRIPTION_MAX): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const head = clean.slice(0, max);
  const sentenceEnd = Math.max(...[". ", "! ", "? ", "… "].map((p) => head.lastIndexOf(p)));
  if (sentenceEnd >= max * 0.55) return head.slice(0, sentenceEnd + 1);
  const cut = head.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > 0 ? cut.slice(0, space) : cut).replace(/[\s,;:.!?«(\-–]+$/, "")}…`;
}

/** Image Open Graph d'une entrée du registre (URL absolue, au moins 1200 px de large si possible). */
export function ogImage(image: string, lang: Locale) {
  const info = imageInfo(image);
  const w = info ? info.widths.find((x) => x >= 1200) ?? info.widths.at(-1) : null;
  return info && w ? { url: `${SITE_URL}/img/${image}-${w}.webp`, width: w, height: Math.round((w * info.h) / info.w), alt: info.alt[lang] } : null;
}

/** Ce qui permet de savoir si une production (et son dossier) existe vraiment en anglais. */
type Translatable = {
  title: Partial<Record<Locale, string>>;
  summary: Partial<Record<Locale, string>>;
  /** Posé par scripts/sync-content.mjs quand l'export ne fournit pas la traduction anglaise. */
  enMissing?: boolean;
};
type TranslatableFile = { established: Partial<Record<Locale, string[]>>; enMissing?: boolean };

/** Vrai si la production a une version anglaise réelle (et son dossier aussi, s'il est fourni). */
export function hasEnglish(p: Translatable, s?: TranslatableFile | null): boolean {
  if (p.enMissing || !p.title.en || !p.summary.en) return false;
  return !s || (!s.enMissing && Array.isArray(s.established.en));
}

export type PageMetaOptions = {
  /** "article" pour les productions ; "website" par défaut. */
  type?: "website" | "article";
  /** Page qui n'existe qu'en français : seule la version fr est déclarée en hreflang. */
  frenchOnly?: boolean;
  /** Retire la page de l'index (version anglaise d'un dossier disponible en français seulement). */
  noindex?: boolean;
  publishedTime?: string | null;
  modifiedTime?: string | null;
};

/**
 * Métadonnées d'une page : titre, description, URL canonique, versions FR/EN, Open Graph et Twitter.
 * L'objet openGraph remplace entièrement celui du layout : il reprend donc siteName, locale et type.
 */
export function pageMeta(
  lang: Locale,
  path: string,
  title: string | null,
  description: string,
  image = "hero_ville",
  opts: PageMetaOptions = {},
): Metadata {
  const clean = path ? `${path.replace(/^\/|\/$/g, "")}/` : "";
  const url = `${SITE_URL}/${lang}/${clean}`;
  const desc = shortDescription(description);
  const img = ogImage(image, lang);
  const og = img ? [img] : [];
  const languages: Record<string, string> = opts.frenchOnly
    ? { fr: `${SITE_URL}/fr/${clean}` }
    : { fr: `${SITE_URL}/fr/${clean}`, en: `${SITE_URL}/en/${clean}`, "x-default": `${SITE_URL}/fr/${clean}` };
  const alternateLocale = opts.frenchOnly ? [] : locales.filter((l) => l !== lang).map((l) => OG_LOCALE[l]);
  const base = {
    siteName: "VIRALL",
    locale: OG_LOCALE[lang],
    ...(alternateLocale.length ? { alternateLocale } : {}),
    title: title ?? "VIRALL",
    description: desc,
    url,
    images: og,
  };
  const openGraph: Metadata["openGraph"] =
    opts.type === "article"
      ? {
          ...base,
          type: "article",
          ...(opts.publishedTime ? { publishedTime: opts.publishedTime } : {}),
          ...(opts.modifiedTime ? { modifiedTime: opts.modifiedTime } : {}),
        }
      : { ...base, type: "website" };
  return {
    ...(title ? { title } : {}),
    description: desc,
    alternates: { canonical: url, languages },
    ...(opts.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph,
    twitter: { card: "summary_large_image", title: title ?? "VIRALL", description: desc, images: og.map((o) => o.url) },
  };
}
