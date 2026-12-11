import type { MetadataRoute } from "next";
import { brands } from "@/content/brands";
import { isVisible, productions } from "@/content/productions";
import { sourceFile } from "@/content/sources";
import { locales, routes, type Locale } from "@/content/i18n";
import { SITE_URL } from "@/lib/paths";
import { hasEnglish } from "@/lib/seo";

export const dynamic = "force-static";

const pageUrl = (l: Locale, p: string) => `${SITE_URL}/${l}/${p ? `${p}/` : ""}`;

export default function sitemap(): MetadataRoute.Sitemap {
  const generated = new Date();
  const priority = (p: string) => (p === "" ? 1 : p.startsWith(routes.media) ? 0.8 : 0.5);
  const entry = (l: Locale, p: string, lastModified: Date | string, langs: readonly Locale[]) => ({
    url: pageUrl(l, p),
    lastModified,
    changeFrequency: "weekly" as const,
    priority: priority(p),
    alternates: {
      languages: {
        ...Object.fromEntries(langs.map((x) => [x, pageUrl(x, p)])),
        // x-default seulement quand la page existe dans plusieurs langues.
        ...(langs.length > 1 ? { "x-default": pageUrl("fr", p) } : {}),
      },
    },
  });

  const pages = ["", routes.media, ...brands.map((b) => `${routes.media}/${b.slug}`), routes.productions, routes.quiz, routes.about, routes.partners, routes.contact, routes.legal, routes.privacy, routes.cookies];
  const fixed = pages.flatMap((p) => locales.map((l) => entry(l, p, generated, locales)));

  // Productions affichées avec leur dossier. Un dossier disponible en français seulement n'a que sa version fr
  // dans le plan du site (la version anglaise existe, mais n'est pas indexée).
  const files = productions.flatMap((prod) => {
    const s = sourceFile(prod.slug);
    if (!isVisible(prod) || !s) return [];
    const p = `${routes.productions}/${prod.slug}`;
    const dates = [s.updated, prod.publishedAt].filter((d): d is string => Boolean(d)).sort();
    const lastModified = dates.at(-1) ?? generated;
    const langs: readonly Locale[] = hasEnglish(prod, s) ? locales : ["fr"];
    return langs.map((l) => entry(l, p, lastModified, langs));
  });

  return [...fixed, ...files];
}
