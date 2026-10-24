import { expect, test, type Page } from "@playwright/test";

/**
 * Critère de réussite : une personne crée son compte, configure son foyer, ajoute ses
 * aliments, obtient des repas adaptés à son budget, modifie son planning et part faire
 * ses courses avec une liste de quantités cohérente.
 */
const shots = process.env.E2E_SCREENSHOTS;

async function shot(page: Page, name: string) {
  if (shots) await page.screenshot({ path: `${shots}/${test.info().project.name}-${name}.png`, fullPage: true });
}

test("parcours complet d'un nouveau foyer", async ({ page }) => {
  const email = `marie-${test.info().project.name}-${Date.now()}@exemple.fr`;

  // 1. Inscription
  await page.goto("/");
  await shot(page, "01-accueil");
  await page.getByRole("link", { name: "Commencer", exact: true }).click();
  await page.getByLabel("Prénom").fill("Marie");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill("une-phrase-secrete");
  await page.getByRole("checkbox", { name: /J'accepte/ }).check();
  await page.getByRole("button", { name: "Créer mon compte gratuit" }).click();

  // 2. Foyer
  await expect(page.getByRole("heading", { name: /Bienvenue Marie/ })).toBeVisible();
  await page.getByLabel("Nom du foyer").fill("Famille Martin");
  await page.getByLabel("Adultes").fill("2");
  await page.getByLabel("Enfants").fill("2");
  await page.getByLabel("Budget courses par semaine (€)").fill("65");
  await shot(page, "02-foyer");
  await page.getByRole("button", { name: "Continuer" }).click();

  // 3. Préférences : sans porc, allergie aux arachides, champignons refusés
  await expect(page.getByRole("heading", { name: /Ce que vous mangez/ })).toBeVisible();
  await page.getByText("Sans porc", { exact: true }).click();
  await page.getByText("Arachides", { exact: true }).click();
  await page.getByLabel("Ajouter un aliment refusé").fill("champi");
  await page.getByRole("option", { name: "Champignons de Paris" }).click();
  await expect(page.getByRole("button", { name: "Retirer Champignons de Paris" })).toBeVisible();
  await page.getByRole("button", { name: "Continuer" }).click();

  // 4. Placard : basiques
  await expect(page.getByRole("heading", { name: "Ce que vous avez déjà" })).toBeVisible();
  for (const name of ["Sel", "Poivre moulu", "Huile de tournesol", "Riz long"]) {
    await page.getByText(name, { exact: true }).click();
  }
  await page.getByRole("button", { name: "Ajouter au placard" }).click();
  await expect(page.getByText("4 produit(s) ajouté(s) au placard.")).toBeVisible();
  await shot(page, "03-placard-accueil");
  await page.getByRole("button", { name: "Créer mon premier planning" }).click();

  // 5. Planning généré dans le budget
  await expect(page.getByRole("heading", { name: "Planning des repas" })).toBeVisible();
  await expect(page.getByText("Votre planning est prêt !")).toBeVisible();
  await expect(page.getByText("Dans le budget ✓")).toBeVisible();
  const meals = page.locator("article");
  await expect(meals).toHaveCount(7);
  await shot(page, "04-planning");

  // Aucun repas avec porc ou champignons
  const titles = await meals.locator("a").allInnerTexts();
  for (const t of titles) expect(t).not.toMatch(/lardons|jambon|saucisse|porc|champignon|quiche|croque|cantonais/i);

  // 6. Modifier le planning : remplacer le premier repas, verrouiller le deuxième
  const first = meals.first();
  const firstTitle = await first.locator("a").first().innerText();
  await first.getByRole("button", { name: "Remplacer" }).click();
  const option = first.getByRole("listitem").first().getByRole("button");
  await expect(option).toBeVisible();
  const chosen = (await option.innerText()).split("\n")[0];
  await option.click();
  await expect(meals.first().locator("a").first()).not.toHaveText(firstTitle);
  void chosen;
  await meals.nth(1).getByRole("button", { name: /^Verrouiller/ }).click();
  await expect(meals.nth(1).getByText("Verrouillé")).toBeVisible();

  // 7. Ajouter un aliment au placard
  await page.goto("/placard");
  await page.getByRole("combobox", { name: "Aliment" }).fill("pâtes");
  await page.getByRole("option", { name: "Pâtes courtes" }).click();
  await page.getByLabel("Quantité").fill("1");
  await page.getByLabel("Unité").selectOption("kg");
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(page.getByText("Ajouté au placard.")).toBeVisible();
  await expect(page.getByText("Pâtes courtes", { exact: true })).toBeVisible();
  await shot(page, "05-placard");

  // 8. Liste de courses cohérente
  await page.goto("/courses");
  await expect(page.getByRole("heading", { name: "Liste de courses" })).toBeVisible();
  const items = page.getByRole("checkbox");
  const count = await items.count();
  expect(count).toBeGreaterThan(5);
  // Le sel et le riz du placard ne sont pas à acheter en entier
  await expect(page.getByRole("checkbox", { name: /^Sel/ })).toHaveCount(0);
  await shot(page, "06-courses");

  // Cocher deux articles, ajouter un article, terminer les courses
  await items.nth(0).click();
  await items.nth(1).click();
  await expect(page.getByText(/2 \/ \d+ articles dans le panier/)).toBeVisible();
  await page.getByLabel("Ajouter un article").fill("Éponges");
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: /Éponges/ })).toBeVisible();
  await page.reload();
  await expect(page.getByText(/2 \/ \d+ articles dans le panier/)).toBeVisible();
  await page.getByLabel("Montant réellement dépensé (€)").fill("12,40");
  await page.getByRole("button", { name: "J'ai terminé mes courses" }).click();
  await expect(page.getByText(/Courses terminées/).first()).toBeVisible();

  // 9. Tableau de bord : budget restant, repas, courses
  await page.goto("/tableau-de-bord");
  await expect(page.getByRole("heading", { name: "Budget restant" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Repas prévus" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Courses à faire" })).toBeVisible();
  await expect(page.getByText("12,40 €")).toBeVisible();
  await shot(page, "07-tableau-de-bord");
});

test("pages publiques et sécurité de base", async ({ page, request }) => {
  const res = await request.get("/tableau-de-bord", { maxRedirects: 0 });
  expect([302, 303, 307]).toContain(res.status());
  await page.goto("/connexion");
  await page.getByLabel("Adresse e-mail").fill(`inconnu-${Date.now()}@exemple.fr`);
  await page.getByLabel("Mot de passe", { exact: true }).fill("mauvais-mot-de-passe");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "incorrect" })).toContainText("E-mail ou mot de passe incorrect");
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  expect((await manifest.json()).display).toBe("standalone");
  const webhook = await request.post("/api/stripe/webhook", { data: "{}" });
  expect([400, 503]).toContain(webhook.status());
});

test("chaque page de l'application se charge sans erreur (compte administrateur)", async ({ page }) => {
  test.skip(test.info().project.name !== "desktop", "Une seule passe suffit");
  const email = "admin@exemple.fr";
  await page.goto("/inscription");
  await page.getByLabel("Prénom").fill("Admin");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill("une-phrase-secrete");
  await page.getByRole("checkbox", { name: /J'accepte/ }).check();
  await page.getByRole("button", { name: "Créer mon compte gratuit" }).click();
  const exists = page.getByText("Un compte existe déjà");
  await expect(page.getByRole("heading", { name: /Bienvenue/ }).or(exists)).toBeVisible();
  if (await exists.isVisible()) {
    await page.goto("/connexion");
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByLabel("Mot de passe", { exact: true }).fill("une-phrase-secrete");
    await page.getByRole("button", { name: "Se connecter" }).click();
    await page.waitForURL(/tableau-de-bord|bienvenue/);
  } else {
    await page.getByRole("button", { name: "Continuer" }).click();
    await page.getByRole("button", { name: "Continuer" }).click();
    await page.getByRole("button", { name: "Créer mon premier planning" }).click();
    await expect(page.getByText("Votre planning est prêt !")).toBeVisible();
  }
  const paths = ["/tableau-de-bord", "/planning", "/planning/historique", "/courses", "/placard", "/recettes", "/recettes/dahl-lentilles-corail?portions=6", "/foyer", "/prix", "/abonnement", "/compte", "/admin", "/bienvenue?etape=2"];
  for (const path of paths) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBeLessThan(400);
    expect(new URL(page.url()).pathname, path).not.toBe("/connexion");
    await expect(page.getByRole("heading", { level: 1 }).first(), path).toBeVisible();
    await expect(page.getByText("Cette page n'a pas pu se charger")).toHaveCount(0);
    if (shots) await page.screenshot({ path: `${shots}/pages${path.replace(/[/?=]/g, "_")}.png`, fullPage: true });
  }
  // Fiche recette : quantités ajustées à 6 portions (recette de base pour 4)
  await page.goto("/recettes/dahl-lentilles-corail?portions=6");
  await expect(page.getByText("450 g").first()).toBeVisible(); // 300 g de lentilles × 1,5
});
