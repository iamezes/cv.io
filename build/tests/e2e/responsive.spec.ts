import { expect, test } from "@playwright/test";
import { makeContent, makeUser, ok, PASSWORD, service } from "../helpers";

test("aucun débordement horizontal ni erreur console, du mobile au bureau", async ({ page }) => {
  const c = await makeContent();
  const admin = await makeUser("admin");
  await ok(service.from("user_entitlements").insert({ user_id: admin.id, product_id: c.product.id }).select());
  const problems: string[] = [];
  page.on("console", (m) => m.type() === "error" && problems.push(`${page.url()} ${m.text()}`));
  page.on("pageerror", (e) => problems.push(`${page.url()} ${e.message}`));
  const visitor = ["/", "/methode", "/formations", `/formations/${c.course.slug}`, `/formations/${c.course.slug}/${c.preview.id}`, "/ressources", `/ressources/${c.resource.slug}`, "/tarifs", "/faq", "/cgv", "/credits", "/connexion", "/inscription"];
  const signed = ["/espace", "/espace/formations", "/espace/catalogue", `/espace/formations/${c.course.slug}`, `/espace/formations/${c.course.slug}/${c.lesson.id}`, "/espace/bibliotheque", "/espace/achats", "/espace/profil", "/espace/progression", "/admin", "/admin/statistiques", "/admin/utilisateurs", "/admin/commandes", "/admin/offres", `/admin/formations/${c.course.id}`, `/admin/ressources/${c.resource.id}`, "/admin/contenus", "/admin/import", "/admin/fichiers"];
  const visit = async (paths: string[]) => {
    for (const path of paths)
      for (const width of [360, 820, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        if (width === 360) expect((await page.goto(path))?.status(), path).toBe(200);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (over > 0) problems.push(`${path} déborde de ${over}px à ${width}px`);
      }
  };
  await visit(visitor);
  await page.goto("/connexion");
  await page.getByLabel("Email").fill(admin.email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL("/espace");
  await visit(signed);
  expect(problems).toEqual([]);
});

test("le menu mobile donne accès à toutes les pages", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto("/");
  await page.getByRole("button", { name: "Ouvrir le menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Formations" }).click();
  await expect(page).toHaveURL(/formations/);
  await expect(page.getByRole("dialog")).toBeHidden();
});
