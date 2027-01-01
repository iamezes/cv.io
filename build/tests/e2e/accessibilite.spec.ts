import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { makeContent, makeUser, ok, PASSWORD, service } from "../helpers";

// Firefox analyse chaque page plus lentement.
test.describe.configure({ timeout: 150_000 });

/** WCAG 2.2 A et AA, pour ce qu'axe sait détecter automatiquement. */
async function audit(page: Page, paths: string[]) {
  const problems: string[] = [];
  for (const path of paths) {
    await page.goto(path);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
    for (const v of violations) problems.push(`${path} ${v.id} : ${v.nodes.slice(0, 3).map((n) => `${n.target.join(" ")} ${n.any[0]?.message ?? ""}`).join(" | ")}`);
  }
  expect(problems).toEqual([]);
}

test("site public sans défaut d'accessibilité détecté", async ({ page }) => {
  const c = await makeContent();
  await audit(page, ["/", "/methode", "/formations", `/formations/${c.course.slug}`, `/formations/${c.course.slug}/${c.preview.id}`, "/ressources", `/ressources/${c.resource.slug}`, "/tarifs", "/faq", "/cgv", "/credits", "/connexion", "/inscription", "/mot-de-passe-oublie"]);
});

test("espaces membre et administration sans défaut d'accessibilité détecté", async ({ page }) => {
  const [c, admin] = await Promise.all([makeContent(), makeUser("admin")]);
  await ok(service.from("user_entitlements").insert({ user_id: admin.id, product_id: c.product.id }).select());
  await page.goto("/connexion");
  await page.getByLabel("Email").fill(admin.email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL("/espace");
  await audit(page, ["/espace", "/espace/formations", "/espace/catalogue", `/espace/formations/${c.course.slug}/${c.lesson.id}`, "/espace/bibliotheque", "/espace/favoris", "/espace/historique", "/espace/achats", "/espace/profil", "/espace/progression",
    "/admin", "/admin/statistiques", "/admin/utilisateurs", `/admin/utilisateurs/${admin.id}`, "/admin/commandes", "/admin/offres", `/admin/formations/${c.course.id}`, `/admin/chapitres/${c.lesson.id}`, `/admin/ressources/${c.resource.id}`, "/admin/contenus", "/admin/import", "/admin/fichiers", "/admin/journal"]);
});
