// Applique un export de contenus au site : npm run sync -- <export.json> [--racine <dossier des images>]
// Écrit content/productions.auto.json (productions, dossiers de sources, images) et dépose les images
// nouvelles dans assets/images. Le contenu écrit à la main (productions.ts, sources.ts, images.ts) prime
// toujours : une production déjà présente à la main n'est jamais remplacée.
// Un dossier généré est toujours en statut « review » : il passe en « verified » après relecture humaine,
// en recopiant l'entrée dans content/sources.ts.
// Langues : l'anglais n'est jamais fabriqué à partir du français. Un champ sans traduction reste absent
// (clé « en » omise) et la production comme son dossier portent alors « enMissing: true » ; le site affiche
// le dossier en français, signale qu'il n'existe qu'en français et le retire de l'index pour l'anglais.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const args = process.argv.slice(2);
const fichier = args.find((a) => !a.startsWith("--"));
if (!fichier) {
  console.error("Usage : npm run sync -- <export.json> [--racine <dossier>]");
  process.exit(2);
}
const exp = JSON.parse(fs.readFileSync(fichier, "utf8"));
if (exp.schema !== 1 || !Array.isArray(exp.productions)) throw new Error("Export illisible (schema 1 attendu)");
const iR = args.indexOf("--racine");
const racine = iR >= 0 ? args[iR + 1] : exp.racine || path.dirname(fichier);

const manuels = new Set([...fs.readFileSync("content/productions.ts", "utf8").matchAll(/\n    slug: "([^"]+)"/g)].map((m) => m[1]));
const today = new Date().toISOString().slice(0, 10);
const cible = "content/productions.auto.json";
let avant = null; // fichier précédent : sert à garder les dates quand rien n'a changé
try { avant = JSON.parse(fs.readFileSync(cible, "utf8")); } catch {}

// Textes visibles : on retire les notes internes de travail et les tirets cadratins.
const NOTE_INTERNE = /le script dit|\bscript\s*:|à vérifier|à confirmer|\bTODO\b|\bFIXME\b/i;
const propre = (v) => {
  if (typeof v !== "string") return "";
  let t = v.replace(/\s*\([^()]*\)/g, (m) => (NOTE_INTERNE.test(m) ? "" : m)); // parenthèse de travail
  if (NOTE_INTERNE.test(t)) t = t.split(/\s*;\s*/).filter((x) => x && !NOTE_INTERNE.test(x)).join(" ; "); // membre de phrase de travail
  t = t.replace(/\s*—\s*/g, ", ").replace(/,(\s*,)+/g, ",").replace(/\s{2,}/g, " ").trim();
  return t.replace(/^[,;]\s*|\s*[,;]$/g, "").trim();
};
/** Texte bilingue : l'anglais n'est repris que s'il existe vraiment (jamais recopié du français). */
const deux = (o, def = "") => {
  const fr = propre(o?.fr) || def;
  const en = propre(o?.en);
  return en ? { fr, en } : { fr };
};
/** Phrase complète : majuscule initiale, ponctuation finale. */
const phrase = (v) => {
  let t = (v || "").trim().replace(/\s*[;,:]$/, "");
  if (!t) return "";
  t = t.replace(/^(«\s*)?(\p{Ll})/u, (m, g, c) => (g || "") + c.toUpperCase());
  return /[.!?…]\s*»?$/.test(t) ? t : `${t}.`;
};
// « Notre lecture » : seulement les vraies interprétations (la remarque du registre la présente comme une lecture,
// une leçon ou une conclusion du récit). Les simples formulations de script et les faits ne sont pas repris.
const LECTURE_OUI = /lecture|leçon|interprétation|conclusion|opinion|sens de son/i;
const LECTURE_NON = /^\s*(formulation|formule de récit|ouverture|définition|dit\b)/i;
/** Références : fragments recollés (l'export coupe parfois un titre sur ses virgules), URL reprise si fournie. */
const references = (liste) => {
  const res = [];
  const vus = new Set();
  const ajoute = (brut) => {
    let titre = "";
    let url = "";
    if (brut && typeof brut === "object") {
      titre = String(brut.titre ?? brut.title ?? brut.texte ?? "");
      url = String(brut.url ?? brut.lien ?? "");
    } else {
      titre = String(brut ?? "");
      url = (titre.match(/https?:\/\/[^\s)»,;]+/) || [""])[0];
      if (url) titre = titre.replace(url, "").replace(/\(\s*\)|<\s*>/g, "");
    }
    url = /^https?:\/\/[^\s]+$/.test(url) ? url.replace(/[.,]$/, "") : "";
    titre = propre(titre).replace(/\s*[:,]$/, "") || url;
    if (!titre || vus.has(titre)) return;
    vus.add(titre);
    res.push({ kind: genre(titre), title: titre, ...(url && { url }) });
  };
  const ouvre = (x) => (x.match(/\(/g) || []).length - (x.match(/\)/g) || []).length;
  let tampon = null;
  for (const brut of liste || []) {
    if (typeof brut !== "string") { if (tampon) ajoute(tampon); tampon = null; ajoute(brut); continue; }
    if (tampon != null) { ajoute(`${tampon}, ${brut}`); tampon = null; continue; } // un seul recollage
    if (ouvre(brut) > 0) { tampon = brut; continue; }
    ajoute(brut);
  }
  if (tampon) ajoute(tampon);
  return res;
};
const genre = (s) =>
  /wikip|britannica|encyclop|larousse/i.test(s) ? "encyclopedie"
  : /rapport|lettre|arrêt|journal des marches|archives|hansard|traité|compte rendu|proposition de loi|journal officiel/i.test(s) ? "primaire"
  : /ministère|office|institut|cnrs|musée|museum|library|bibliothèque|ligue|sénat|assemblée|national/i.test(s) ? "institution"
  : "article";

const out = { genere_le: exp.genere_le || null, productions: [], sources: {}, images: {}, publications: {} };
let nouvellesImages = 0;
const vus = new Set();

for (const p of exp.productions) {
  if (!/^[a-z0-9-]+$/.test(p.slug || "")) { console.warn(`Ignoré (slug invalide) : ${p.id}`); continue; }
  if (manuels.has(p.slug) || vus.has(p.slug)) continue; // le manuel prime ; un slug une seule fois
  const titre = deux(p.titre, p.id);
  const cle = (i) => `auto_${p.slug.replace(/-/g, "_")}_${i + 1}`;
  const images = (p.images || []).slice(0, 2);
  for (const [i, rel] of images.entries()) {
    const k = cle(i);
    const dest = `assets/images/${k}.webp`;
    const src = path.isAbsolute(rel) ? rel : path.join(racine, rel);
    if (!fs.existsSync(dest)) {
      if (!fs.existsSync(src)) { console.warn(`Image absente : ${src}`); continue; }
      await sharp(src).rotate().webp({ quality: 90 }).toFile(dest);
      nouvellesImages++;
    }
    out.images[k] = {
      alt: { fr: `Reconstitution de la production « ${titre.fr} »`, en: `Reconstruction from the production "${titre.en ?? titre.fr}"` },
      source: "production", provenance: `Extrait des productions VIRALL Époques (${p.slug})`, licence: "Propriété de VIRALL", ai: true, reconstitution: true,
    };
  }
  const image = out.images[cle(0)] ? cle(0) : null;
  if (!image) { console.warn(`Ignoré (aucune image) : ${p.slug}`); continue; }
  vus.add(p.slug); // après le test d'image : une production sans image ne fait pas perdre la suivante du même slug

  // Affirmations par statut. Traduction anglaise reprise seulement si l'export la fournit (champ en ou texte_en).
  const par = (st) =>
    (p.affirmations || [])
      .filter((a) => a.statut === st)
      .map((a) => ({ fr: propre(a.texte), en: propre(a.en ?? a.texte_en) }))
      .filter((x) => x.fr);
  const bloc = (st) => {
    const l = par(st);
    if (!l.length) return undefined;
    return l.every((x) => x.en) ? { fr: l.map((x) => x.fr), en: l.map((x) => x.en) } : { fr: l.map((x) => x.fr) };
  };
  const lectures = (p.affirmations || [])
    .filter((a) => a.statut === "interpretation" && LECTURE_OUI.test(a.remarque || "") && !LECTURE_NON.test(a.remarque || ""))
    .map((a) => ({ fr: phrase(propre(a.texte)), en: phrase(propre(a.en ?? a.texte_en)) }))
    .filter((x) => x.fr);
  const reading = lectures.length
    ? { fr: lectures.map((x) => x.fr).join(" "), ...(lectures.every((x) => x.en) && { en: lectures.map((x) => x.en).join(" ") }) }
    : undefined;
  const established = bloc("etabli") ?? { fr: [], en: [] };
  const rubriques = { established, debated: bloc("debattu"), legend: bloc("legende"), simplifications: bloc("simplification"), reading, openQuestions: bloc("question") };
  const summary = deux(p.resume);
  const enMissing = !titre.en || !summary.en || Object.values(rubriques).some((r) => r && !r.en);
  // Période : reprise en anglais seulement si elle ne contient que des chiffres (sinon elle attend une traduction).
  const periode = propre(p.periode);
  const period = /^[\d\s–-]*$/.test(periode) ? { fr: periode, en: periode } : { fr: periode };

  out.productions.push({
    slug: p.slug, brand: "epoques", title: titre, summary,
    period, category: { fr: "Histoire", en: "History" },
    format: p.format === "episode" ? "episode" : "vertical", durationSec: p.duree_secondes ?? null,
    status: "soon", publishedAt: null, image, links: [],
    ...(enMissing && { enMissing: true }),
  });
  const entree = {
    status: "review", updated: today,
    ...(enMissing && { enMissing: true }),
    ...Object.fromEntries(Object.entries(rubriques).filter(([, v]) => v)),
    references: references(p.sources),
  };
  // La date « updated » ne change que si le contenu du dossier a changé.
  const ancien = avant?.sources?.[p.slug];
  const sansMaj = (o) => JSON.stringify({ ...o, updated: null });
  if (ancien?.updated && sansMaj(ancien) === sansMaj(entree)) entree.updated = ancien.updated;
  out.sources[p.slug] = entree;
}

// Vidéos publiées (registre publication/publications.json de VIRALL_n8n) : date, liens des plateformes et
// identifiant YouTube pour le lecteur. Appliquées dans content/productions.ts, y compris aux productions écrites à la main.
// Seuls les liens publics des comptes VIRALL Époques passent ; tout autre lien est ignoré.
const MOTIFS = {
  YouTube: /^https:\/\/(www\.)?youtube\.com\/(shorts\/|watch\?v=)[A-Za-z0-9_-]{11}$/,
  TikTok: /^https:\/\/www\.tiktok\.com\/@virall\.epoques\/video\/\d{8,25}$/,
  Instagram: /^https:\/\/www\.instagram\.com\/(reel|p)\/[A-Za-z0-9_-]+\/?$/,
  Facebook: /^https:\/\/(www\.)?facebook\.com\/(reel\/\d+|[A-Za-z0-9.]+\/videos\/\d+)\/?$/,
  Threads: /^https:\/\/www\.threads\.(com|net)\/@virall\.epoques\/post\/[A-Za-z0-9_-]+\/?$/,
  X: /^https:\/\/(x|twitter)\.com\/VirallEpoques\/status\/\d+$/,
};
for (const [slug, v] of Object.entries(exp.publications || {})) {
  if (!/^[a-z0-9-]+$/.test(slug) || !v || !/^\d{4}-\d\d-\d\dT/.test(v.publie_le || "")) { console.warn(`Publication ignorée : ${slug}`); continue; }
  const links = Object.keys(MOTIFS).filter((pl) => MOTIFS[pl].test(v.liens?.[pl] || "")).map((pl) => ({ platform: pl, url: v.liens[pl] }));
  if (!links.length) { console.warn(`Publication sans lien valide : ${slug}`); continue; }
  const yt = /^[A-Za-z0-9_-]{11}$/.test(v.youtubeId || "") ? v.youtubeId : undefined;
  out.publications[slug] = { publishedAt: v.publie_le.slice(0, 10), links, ...(yt && { youtubeId: yt }) };
}

// La date de génération ne change le fichier que si le contenu change (sinon un commit et un déploiement chaque nuit pour rien).
const sansDate = (o) => JSON.stringify({ ...o, genere_le: null });
if (avant && sansDate(avant) === sansDate(out)) out.genere_le = avant.genere_le;
fs.writeFileSync(cible, JSON.stringify(out, null, 1) + "\n");
console.log(`Synchronisation : ${out.productions.length} production(s) ajoutée(s) automatiquement, ${Object.keys(out.publications).length} vidéo(s) publiée(s), ${nouvellesImages} image(s) nouvelle(s). Lancer ensuite npm run images.`);
