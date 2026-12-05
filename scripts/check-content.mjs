// Contrôle de cohérence des contenus avant publication : npm run check
// Vérifie que chaque image citée existe dans le registre et a été optimisée, que les marques et productions sont complètes.
import fs from "node:fs";

const read = (p) => fs.readFileSync(p, "utf8");
const meta = JSON.parse(read("content/image-meta.json"));
const imagesTs = read("content/images.ts");
const auto = JSON.parse(read("content/productions.auto.json"));
const registered = new Set([...[...imagesTs.matchAll(/^  ([a-z0-9_]+): \{/gm)].map((m) => m[1]), ...Object.keys(auto.images || {})]);
const errors = [];

const used = [
  ...[...read("content/brands.ts").matchAll(/image: "([^"]+)"/g)].map((m) => m[1]),
  ...[...read("content/brands.ts").matchAll(/gallery: \[([^\]]+)\]/g)].flatMap((m) => [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1])),
  ...[...read("content/productions.ts").matchAll(/image: "([^"]+)"/g)].map((m) => m[1]),
  ...[...read("app/[lang]/page.tsx").matchAll(/<Picture id="([a-z0-9_]+)"/g)].map((m) => m[1]),
  ...(auto.productions || []).map((p) => p.image),
];
for (const k of new Set(used)) {
  if (!registered.has(k)) errors.push(`Image « ${k} » utilisée mais absente de content/images.ts`);
  if (!meta[k]) errors.push(`Image « ${k} » non optimisée : déposer assets/images/${k}.webp puis lancer npm run images`);
}
for (const k of registered) if (!meta[k]) errors.push(`Image « ${k} » enregistrée sans fichier optimisé`);

const brands = read("content/brands.ts");
for (const field of ["tagline", "mission", "themes", "formats", "collaboration", "domain"]) {
  const n = (brands.match(new RegExp(`\\n    ${field}: \\{`, "g")) || []).length;
  const total = (brands.match(/\n    slug: "/g) || []).length;
  if (n !== total) errors.push(`Marques : champ « ${field} » présent ${n} fois pour ${total} marques`);
}

// Productions générées : chaque production a un dossier généré.
for (const p of auto.productions || []) if (!(auto.sources || {})[p.slug]) errors.push(`Production générée « ${p.slug} » sans dossier de sources`);

// Sources : chaque production a un dossier ; une vidéo publiée exige un dossier vérifié.
const prodTs = read("content/productions.ts");
const srcTs = read("content/sources.ts");
for (const m of prodTs.matchAll(/\n    slug: "([^"]+)",[\s\S]*?\n    status: "(soon|published)"/g)) {
  const [, slug, status] = m;
  const entry = srcTs.match(new RegExp(`\\n  "?${slug}"?: \\{\\n    status: "(verified|review)"`));
  if (!entry) errors.push(`Production « ${slug} » sans dossier de sources dans content/sources.ts`);
  else if (status === "published" && entry[1] !== "verified") errors.push(`Production « ${slug} » publiée avec un dossier de sources non vérifié`);
}

// Vidéos publiées (registre automatique) : chaque slug doit correspondre à une production du site.
// Une vidéo publiée dont le dossier est encore en relecture reste affichée (demande du fondateur du 04/12/2026 :
// une vidéo publiée doit se retrouver sur le site) ; sa page de sources porte alors la mention « relecture en cours ».
const tousSlugs = new Set([...[...prodTs.matchAll(/\n    slug: "([^"]+)"/g)].map((m) => m[1]), ...(auto.productions || []).map((p) => p.slug)]);
const enRelecture = [];
for (const [slug, pub] of Object.entries(auto.publications || {})) {
  if (!tousSlugs.has(slug)) console.warn(`Publication « ${slug} » sans production sur le site : ignorée à l'affichage`);
  if (!pub.links?.length) errors.push(`Publication « ${slug} » sans lien`);
  const manuel = srcTs.match(new RegExp(`\\n  "?${slug}"?: \\{\\n    status: "(verified|review)"`));
  const st = manuel ? manuel[1] : auto.sources?.[slug]?.status;
  if (st !== "verified") enRelecture.push(slug);
}
if (enRelecture.length) console.log(`Vidéos publiées dont le dossier de sources est en relecture : ${enRelecture.join(", ")}`);

if (errors.length) {
  console.error("Contrôle des contenus : " + errors.length + " problème(s)\n- " + errors.join("\n- "));
  process.exit(1);
}
console.log(`Contrôle des contenus : OK (${registered.size} images, ${new Set(used).size} utilisées)`);
