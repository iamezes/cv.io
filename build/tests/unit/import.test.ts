import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { courseExample, parseImport, resourceExample, type ImportCourse, type ImportResource } from "@/features/admin/import";

const course = (body: string, head = "titre: Ma formation\nacces: membres") => parseImport(`---\ntype: formation\n${head}\n---\n${body}`);

test("les exemples affichés en administration sont valides", () => {
  const { item, warnings } = parseImport(courseExample);
  const c = item as ImportCourse;
  expect(warnings).toEqual([]);
  expect(c).toMatchObject({ slug: "titre-de-la-formation", access: "product", product: "formation-principale", skills: ["Prospection", "Offre"], description: "Présentation de la formation, en Markdown." });
  expect(c.modules).toHaveLength(1);
  expect(c.modules[0].lessons.map((l) => [l.duration, l.preview, !!l.video])).toEqual([[12, true, true], [null, false, false]]);
  expect(c.modules[0].lessons[0].body).toBe("Texte du chapitre. Les intertitres commencent à ###.");
  const r = parseImport(resourceExample).item as ImportResource;
  expect(r).toMatchObject({ category: "prompts", access: "member", product: null, tags: ["vente", "email"], instructions: "Mode d'emploi (facultatif)." });
});

test("un # dans un bloc de code n'ouvre pas de module, y compris dans un bloc imbriqué", () => {
  const body = "# M\n## C\n````md\n```\n# pas un module\n```\n## ni un chapitre\n````\n### Intertitre\nfin";
  const c = course(body).item as ImportCourse;
  expect(c.modules).toHaveLength(1);
  expect(c.modules[0].lessons).toHaveLength(1);
  expect(c.modules[0].lessons[0].body).toContain("## ni un chapitre");
});

test("fins de ligne Windows et BOM acceptés, images locales signalées", () => {
  const { item, warnings } = parseImport("\uFEFF---\r\ntype: formation\r\ntitre: A\r\nacces: public\r\n---\r\n# M\r\n## C\r\n![x](img/a.png)\r\n");
  expect((item as ImportCourse).modules[0].lessons[0].body).toBe("![x](img/a.png)");
  expect(warnings[0]).toMatch(/1 image/);
});

test.each([
  ["sans en-tête", () => parseImport("# Titre"), /en-tête/],
  ["champ mal orthographié", () => course("# M", "titre: A\nresumé court: x\nacces: public"), /champ inconnu/],
  ["droit manquant", () => course("# M\n## C\nx", "titre: A"), /droit/],
  ["chapitre hors module", () => course("## C\nx"), /aucun module/],
  ["modules en double", () => course("# M\n## C\nx\n# m\n## D\nx"), /deux modules/],
  ["vidéo d'un autre site", () => course("# M\n## C\nvidéo: https://exemple.fr/v.mp4"), /YouTube ou Vimeo/],
  ["bloc de code ouvert", () => course("# M\n## C\n```\nx"), /pas refermé/],
])("refuse : %s", (_, run, message) => expect(run).toThrow(message));

test("toutes les ressources livrées en brouillon sont importables, avec des identifiants uniques", () => {
  const dir = "content/ressources";
  const items = readdirSync(dir).filter((f) => f !== "LISEZ-MOI.md").map((f) => parseImport(readFileSync(`${dir}/${f}`, "utf8")));
  expect(items.length).toBeGreaterThanOrEqual(10);
  expect(new Set(items.map((i) => i.item.slug)).size).toBe(items.length);
  expect(items.flatMap((i) => i.warnings)).toEqual([]);
});
