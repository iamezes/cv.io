import { embedUrl, slugify } from "@/lib/utils";

/** Lecture des fichiers Markdown d'import. Sans accès à la base : tout est testable seul. */
type Access = { access: "public" | "member" | "product"; product: string | null };
export type ImportLesson = { title: string; duration: number | null; video: string | null; preview: boolean; body: string };
export type ImportModule = { title: string; summary: string; lessons: ImportLesson[] };
export type ImportCourse = Access & { kind: "course"; slug: string; title: string; summary: string; category: string; skills: string[]; description: string; modules: ImportModule[] };
export type ImportResource = Access & { kind: "resource"; slug: string; name: string; description: string; category: string; difficulty: string; tags: string[]; content: string; instructions: string };
export type Parsed = { item: ImportCourse | ImportResource; warnings: string[] };

export const INSTRUCTIONS_MARK = "<!-- instructions -->";

export const courseExample = `---
type: formation
titre: Titre de la formation
resume: Une phrase affichée dans le catalogue.
categorie: Business
competences: Prospection, Offre
acces: acheteurs
droit: formation-principale
---
Présentation de la formation, en Markdown.

# Titre du premier module
Résumé du module (facultatif).

## Titre du premier chapitre
durée: 12
vidéo: https://www.youtube.com/watch?v=dQw4w9WgXcQ
aperçu: oui

Texte du chapitre. Les intertitres commencent à ###.

## Titre du deuxième chapitre

Texte du chapitre.
`;

export const resourceExample = `---
type: ressource
nom: Nom de la ressource
description: À quoi elle sert, en une phrase.
categorie: prompts
niveau: debutant
tags: vente, email
acces: membres
---
Texte copié par le bouton « Copier ».

${INSTRUCTIONS_MARK}

Mode d'emploi (facultatif).
`;

const fail = (why: string): never => {
  throw new Error(why);
};
const list = (text = "") => [...new Set(text.split(",").map((s) => s.trim()).filter(Boolean))];

function readHeader(source: string, allowed: string[]) {
  const fields: Record<string, string> = {};
  for (const line of source.split("\n")) {
    if (!line.trim()) continue;
    const [, rawKey, value] = line.match(/^([^:]+):\s*(.*)$/) ?? fail(`ligne d'en-tête illisible : « ${line.trim()} ».`);
    const key = slugify(rawKey);
    if (!allowed.includes(key)) fail(`champ inconnu dans l'en-tête : « ${rawKey.trim()} ». Champs possibles : ${allowed.join(", ")}.`);
    if (key in fields) fail(`le champ « ${rawKey.trim()} » figure deux fois dans l'en-tête.`);
    fields[key] = value.trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  return fields;
}

function readAccess(fields: Record<string, string>): Access {
  const access = ({ public: "public", membres: "member", acheteurs: "product" } as Record<string, Access["access"]>)[slugify(fields.acces || "acheteurs")];
  if (!access) return fail("« acces » doit valoir public, membres ou acheteurs.");
  if (access === "product" && !fields.droit) fail("indiquez « droit » : l'identifiant du droit d'accès requis, par exemple formation-principale.");
  return { access, product: access === "product" ? slugify(fields.droit) : null };
}

/** Découpe aux titres de niveau 1 et 2, sans se laisser tromper par un bloc de code. */
function* sections(text: string) {
  let fence = "";
  let current = { level: 0, title: "", lines: [] as string[] };
  for (const line of text.split("\n")) {
    const mark = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (mark) {
      if (!fence) fence = mark[1];
      else if (mark[1].startsWith(fence) && !mark[2].trim()) fence = "";
    }
    const heading = fence ? null : line.match(/^(#{1,2})\s+(.*?)\s*#*\s*$/);
    if (heading) {
      yield current;
      current = { level: heading[1].length, title: heading[2], lines: [] };
    } else current.lines.push(line);
  }
  if (fence) fail("un bloc de code (```) n'est pas refermé.");
  yield current;
}

function readLesson(title: string, lines: string[]): ImportLesson {
  const lesson: ImportLesson = { title, duration: null, video: null, preview: false, body: "" };
  const where = `chapitre « ${title} »`;
  let i = 0;
  for (; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const [, key, value] = lines[i].match(/^(dur[ée]e|vid[ée]o|aper[çc]u)\s*:\s*(.*?)\s*$/i) ?? [];
    if (!key) break;
    if (/^dur/i.test(key)) {
      const minutes = Number(value.replace(/\s*(min|minutes?)$/i, ""));
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 9999) fail(`${where} : la durée doit être un nombre de minutes.`);
      lesson.duration = minutes;
    } else if (/^vid/i.test(key)) {
      if (!/^https:\/\//.test(value) || !embedUrl(value)) fail(`${where} : la vidéo doit être un lien YouTube ou Vimeo en https.`);
      lesson.video = value;
    } else {
      if (!/^(oui|non)$/i.test(value)) fail(`${where} : « aperçu » doit valoir oui ou non.`);
      lesson.preview = /^oui$/i.test(value);
    }
  }
  lesson.body = lines.slice(i).join("\n").trim();
  return lesson;
}

export function parseImport(source: string): Parsed {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trimStart();
  const [, header, body] = text.match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n([\s\S]*))?$/) ?? fail("le fichier doit commencer par un en-tête entre deux lignes « --- ».");
  const type = header.match(/^type\s*:\s*(.*?)\s*$/m)?.[1];
  const warnings: string[] = [];
  const images = (body ?? "").match(/!\[[^\]]*\]\((?!https:\/\/)[^)]*\)/g)?.length;
  if (images) warnings.push(`${images} image(s) locale(s) ne s'afficheront pas : envoyez-les depuis l'administration, puis remplacez leur adresse.`);

  if (type === "ressource") {
    const f = readHeader(header, ["type", "nom", "identifiant", "description", "categorie", "niveau", "tags", "acces", "droit"]);
    if (!f.nom) fail("« nom » est obligatoire.");
    if (!f.categorie) fail("« categorie » est obligatoire.");
    const difficulty = slugify(f.niveau || "debutant");
    if (!["debutant", "intermediaire", "avance"].includes(difficulty)) fail("« niveau » doit valoir debutant, intermediaire ou avance.");
    const [content, ...rest] = (body ?? "").split(INSTRUCTIONS_MARK);
    if (!content.trim()) fail("la ressource est vide.");
    const slug = slugify(f.identifiant || f.nom) || fail("« identifiant » est invalide.");
    return {
      warnings,
      item: {
        kind: "resource", slug, name: f.nom, description: f.description ?? "", category: slugify(f.categorie), difficulty, tags: list(f.tags),
        content: content.trim(), instructions: rest.join(INSTRUCTIONS_MARK).trim(), ...readAccess(f),
      },
    };
  }
  if (type !== "formation") fail("« type » doit valoir formation ou ressource.");

  const f = readHeader(header, ["type", "titre", "identifiant", "resume", "categorie", "competences", "acces", "droit"]);
  if (!f.titre) fail("« titre » est obligatoire.");
  const slug = slugify(f.identifiant || f.titre) || fail("« identifiant » est invalide.");
  const modules: ImportModule[] = [];
  let description = "";
  for (const s of sections(body ?? "")) {
    if (s.level === 0) description = s.lines.join("\n").trim();
    else if (!s.title) fail("un titre de module ou de chapitre est vide.");
    else if (s.level === 1) {
      if (modules.some((m) => m.title.toLowerCase() === s.title.toLowerCase())) fail(`deux modules s'appellent « ${s.title} ».`);
      modules.push({ title: s.title, summary: s.lines.join("\n").trim(), lessons: [] });
    } else {
      const parent = modules.at(-1) ?? fail(`le chapitre « ${s.title} » (##) n'est dans aucun module (#).`);
      const lesson = readLesson(s.title, s.lines);
      if (!lesson.body && !lesson.video) warnings.push(`Le chapitre « ${s.title} » est vide.`);
      parent.lessons.push(lesson);
    }
  }
  if (!modules.length) fail("aucun module trouvé : un module commence par « # Titre ».");
  for (const m of modules) if (!m.lessons.length) warnings.push(`Le module « ${m.title} » ne contient aucun chapitre.`);
  return { warnings, item: { kind: "course", slug, title: f.titre, summary: f.resume ?? "", category: f.categorie ?? "", skills: list(f.competences), description, modules, ...readAccess(f) } };
}
