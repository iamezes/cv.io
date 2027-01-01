import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import Stripe from "stripe";
import { makeContent, makeUser, ok, PASSWORD, service } from "../helpers";

async function signIn(page: Page, email: string, to = "/espace") {
  await page.goto(`/connexion?next=${encodeURIComponent(to)}`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await page.waitForURL((u) => u.pathname === to.split("?")[0]);
}

async function mailLink(email: string, subject: string) {
  for (let i = 0; i < 30; i++) {
    const list = await (await fetch(`http://127.0.0.1:54324/api/v1/search?query=${encodeURIComponent(`to:${email} subject:"${subject}"`)}`)).json();
    if (list.messages?.length) {
      const mail = await (await fetch(`http://127.0.0.1:54324/api/v1/message/${list.messages[0].ID}`)).json();
      return mail.HTML.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&") as string;
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Aucun email « ${subject} » pour ${email}`);
}

async function webhook(page: Page, type: string, object: object, secret = process.env.STRIPE_WEBHOOK_SECRET!) {
  const payload = JSON.stringify({ id: `evt_${crypto.randomUUID()}`, object: "event", type, data: { object } });
  const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret });
  return page.request.post("/api/stripe/webhook", { data: payload, headers: { "stripe-signature": signature, "content-type": "application/json" } });
}

test("inscription, confirmation par email, déconnexion, mot de passe oublié", async ({ page }) => {
  const email = `e2e-${crypto.randomUUID()}@example.test`;
  await page.goto("/inscription");
  await page.getByLabel("Nom").fill("Camille Test");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByText("Un email de confirmation a été envoyé")).toBeVisible();

  await page.goto("/connexion");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mot de passe", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("Confirme d'abord ton adresse")).toBeVisible();

  await page.goto(await mailLink(email, "Confirme"));
  await expect(page.getByRole("heading", { name: "Bonjour Camille." })).toBeVisible();
  expect(await mailLink(email, "est prêt")).toMatch(/\/espace$/); // email de bienvenue
  await page.getByRole("button", { name: "Se déconnecter" }).click();
  await page.waitForURL("/");
  await page.goto("/espace/profil");
  await expect(page).toHaveURL(/\/connexion\?next=%2Fespace%2Fprofil/);

  await page.goto("/mot-de-passe-oublie");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Recevoir le lien" }).click();
  await expect(page.getByText("un lien de réinitialisation")).toBeVisible();
  await page.goto(await mailLink(email, "Réinitialise"));
  await expect(page).toHaveURL(/\/reinitialisation/);
  await page.getByLabel("Nouveau mot de passe").fill("Nouveau-Passe-77");
  await page.getByLabel("Confirme le mot de passe").fill("Nouveau-Passe-77");
  await page.getByRole("button", { name: "Enregistrer le mot de passe" }).click();
  await expect(page.getByText("Ton mot de passe a été modifié.")).toBeVisible();
});

test("achat, accès après webhook, apprentissage, remboursement", async ({ page }) => {
  const c = await makeContent();
  const user = await makeUser();
  await page.route("https://checkout.stripe.com/**", (r) => r.fulfill({ body: "stripe" }));
  await signIn(page, user.email);

  await page.goto(`/espace/formations/${c.course.slug}`);
  await expect(page.getByText("Cette formation est incluse dans une offre.")).toBeVisible();
  await page.goto(`/espace/formations/${c.course.slug}/${c.lesson.id}`);
  await expect(page).toHaveURL(new RegExp(`/espace/formations/${c.course.slug}$`));
  await page.goto(`/espace/bibliotheque/${c.resource.slug}`);
  expect(await page.content()).not.toContain("Contenu payant");

  await page.goto(`/commande?offre=${c.offer.slug}`);
  await page.getByRole("button", { name: /Payer 97/ }).click();
  await expect(page).toHaveURL(/commande/); // la case est obligatoire
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /Payer 97/ }).click();
  await page.waitForURL(/checkout\.stripe\.com/);
  await expect.poll(async () => (await service.from("orders").select("stripe_session_id").eq("user_id", user.id)).data?.[0]?.stripe_session_id).toBeTruthy();
  const order = await ok(service.from("orders").select("*").eq("user_id", user.id).single());

  await page.goto(`/espace/achats?commande=${order.id}`);
  await expect(page.getByText("Paiement en cours de confirmation")).toBeVisible();
  const session = { id: order.stripe_session_id, metadata: { order_id: order.id }, payment_status: "paid", payment_intent: `pi_${order.id}`, amount_total: 9700, currency: "eur" };
  expect((await webhook(page, "checkout.session.completed", session, "whsec_faux")).status()).toBe(400);
  expect((await webhook(page, "checkout.session.completed", session)).status()).toBe(200);
  await expect(page.getByText("Ton accès est ouvert")).toBeVisible();

  await page.goto(`/espace/formations/${c.course.slug}`);
  await page.getByRole("link", { name: "Commencer", exact: true }).click();
  await expect(page.getByText(`SECRET ${c.preview.title}`)).toBeVisible();
  await page.getByRole("button", { name: "J'ai terminé" }).click();
  await expect(page.getByText(`SECRET ${c.lesson.title}`)).toBeVisible();
  await page.goto("/espace/progression");
  await expect(page.getByRole("progressbar", { name: `Progression de ${c.course.title}` })).toHaveAttribute("aria-valuenow", "50");
  await page.goto("/espace");
  await expect(page.getByRole("heading", { name: c.lesson.title })).toBeVisible();
  await page.getByRole("link", { name: "Reprendre ce chapitre" }).click();
  await expect(page.getByText(`SECRET ${c.lesson.title}`)).toBeVisible();

  await page.goto(`/espace/bibliotheque/${c.resource.slug}`);
  await expect(page.getByText("Contenu payant")).toBeVisible();
  await page.getByRole("button", { name: /^Favori/ }).click();
  await expect.poll(async () => (await service.from("user_favorites").select("*").eq("user_id", user.id)).data?.length).toBe(1);
  await page.goto("/espace/favoris");
  await expect(page.getByRole("link", { name: c.resource.name })).toBeVisible();
  await page.goto("/espace/historique");
  await expect(page.getByText("Ressource consultée")).toBeVisible();

  expect((await webhook(page, "charge.refunded", { payment_intent: session.payment_intent, amount_refunded: 9700 })).status()).toBe(200);
  await page.goto(`/espace/bibliotheque/${c.resource.slug}`);
  await expect(page.getByText("Cette ressource est incluse dans une offre.")).toBeVisible();
});

test("un administrateur crée une formation et une ressource avec fichier, puis gère un membre", async ({ page, browser }) => {
  const s = crypto.randomUUID().slice(0, 8);
  const [admin, member] = await Promise.all([makeUser("admin"), makeUser()]);
  await signIn(page, admin.email, "/admin");
  await expect(page.getByText("Chiffre d'affaires")).toBeVisible();

  await page.goto("/admin/formations/nouveau");
  await page.getByLabel("Titre", { exact: true }).fill(`Formation É2E ${s}`);
  await page.getByRole("button", { name: "Créer", exact: true }).click();
  await expect(page.getByText("Choisissez le droit d'accès requis.")).toBeVisible();
  await expect(page.getByLabel("Titre", { exact: true })).toHaveValue(`Formation É2E ${s}`); // rien n'est perdu
  await page.getByLabel("Conditions d'accès").selectOption("member");
  await page.getByLabel("Publié").check();
  await page.getByRole("button", { name: "Créer", exact: true }).click();
  await expect(page.getByText("Création enregistrée.")).toBeVisible();
  await page.getByRole("link", { name: "Ajouter un module" }).click();
  await expect(page.getByRole("heading", { name: "Nouveau module" })).toBeVisible();
  await page.getByLabel("Titre", { exact: true }).fill("Module un");
  await page.getByRole("button", { name: "Créer", exact: true }).click();
  await page.getByRole("link", { name: "Ajouter un chapitre" }).click();
  await expect(page.getByRole("heading", { name: "Nouveau chapitre" })).toBeVisible();
  await page.getByLabel("Titre", { exact: true }).fill("Chapitre un");
  await page.getByLabel(/^Contenu de la leçon/).fill("# Bonjour\n\n<script>window.pwned=1</script>\n\n```\ncode\n```");
  await page.getByLabel("Publié").check();
  await page.getByRole("button", { name: "Créer", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Chapitre un" })).toBeVisible();

  await page.goto("/admin/ressources/nouveau");
  await page.getByLabel("Nom", { exact: true }).fill(`Ressource E2E ${s}`);
  await page.getByLabel("Catégorie").selectOption({ label: "Prompts" });
  await page.getByLabel("Conditions d'accès").selectOption("member");
  await page.getByText("Fichier à télécharger").locator("..").locator("input[type=file]").setInputFiles({ name: "Mon Skill.zip", mimeType: "application/zip", buffer: Buffer.from("contenu-zip") });
  await expect(page.getByText("mon-skill.zip")).toBeVisible();
  await page.getByLabel("Publié").check();
  await page.getByRole("button", { name: "Créer", exact: true }).click();
  await expect(page.getByText("Création enregistrée.")).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await signIn(other, member.email);
  expect((await other.goto("/admin"))?.status()).toBe(404);
  await other.goto(`/espace/formations/formation-e2e-${s}`);
  await other.getByRole("link", { name: "Commencer", exact: true }).click();
  await expect(other.getByRole("heading", { name: "Bonjour" })).toBeVisible();
  expect(await other.evaluate(() => "pwned" in window)).toBe(false);
  await other.goto("/espace/bibliotheque");
  await other.getByRole("searchbox").fill(`e2e ${s}`);
  await other.getByRole("link", { name: `Ressource E2E ${s}` }).click();
  const href = await other.getByRole("link", { name: "Télécharger" }).getAttribute("href");
  const file = await other.request.get(href!);
  expect(await file.text()).toBe("contenu-zip");
  expect(file.headers()["content-disposition"]).toContain("mon-skill.zip");
  expect((await (await browser.newContext()).request.get(`http://localhost:3000${href}`)).status()).toBe(404);

  await page.goto(`/admin/utilisateurs?q=${member.email}`);
  await page.getByRole("link", { name: "Compte Test" }).click();
  await page.getByRole("button", { name: "Accorder Workflows avancés" }).click();
  await page.getByRole("button", { name: "Révoquer Workflows avancés" }).click();
  await page.getByRole("button", { name: "Révoquer l'accès" }).click();
  await expect(page.getByRole("button", { name: "Accorder Workflows avancés" })).toBeVisible();
  await page.goto("/admin/journal");
  await expect(page.getByText("Accès révoqué").first()).toBeVisible();

  await page.goto(`/admin/formations?q=${s}`);
  await page.getByRole("button", { name: /^Dépublier/ }).click();
  await expect(page.getByText("Brouillon")).toBeVisible();
  await page.getByRole("link", { name: new RegExp(s) }).click();
  await page.getByRole("button", { name: "Supprimer", exact: true }).click();
  await page.getByRole("button", { name: "Supprimer définitivement" }).click();
  await page.waitForURL("/admin/formations");
});

test("les textes et les tarifs modifiés en administration apparaissent sur le site", async ({ page }) => {
  const admin = await makeUser("admin");
  const c = await makeContent();
  await signIn(page, admin.email, "/admin");
  await page.goto("/admin/contenus");
  await page.getByLabel(/^Cookies/).fill(`Texte cookies ${c.s}`);
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Contenus enregistrés.")).toBeVisible();
  await page.goto("/cookies");
  await expect(page.getByText(`Texte cookies ${c.s}`)).toBeVisible();
  await page.goto(`/admin/offres/${c.offer.id}`);
  await page.getByLabel("Prix (€)").fill("123,50");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Modifications enregistrées.")).toBeVisible();
  await page.goto("/tarifs");
  await expect(page.getByText(/123,50\s€/).first()).toBeVisible();
  await service.from("site_settings").delete().eq("key", "cookies");
});

test("la vidéo hébergée reprend où l'élève s'est arrêté", async ({ page }) => {
  const c = await makeContent();
  const user = await makeUser();
  const path = `t/${crypto.randomUUID()}-video.webm`;
  await ok(service.storage.from("private").upload(path, readFileSync("tests/fixtures/video.webm"), { contentType: "video/webm" }));
  await ok(service.from("lesson_contents").update({ video_path: path }).eq("lesson_id", c.preview.id).select());
  await signIn(page, user.email);
  await page.goto(`/espace/formations/${c.course.slug}/${c.preview.id}`);
  const video = page.locator("video");
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThan(0);
  // La page est interactive une fois l'ouverture du chapitre enregistrée.
  await expect.poll(async () => (await service.from("lesson_progress").select("lesson_id").eq("user_id", user.id)).data?.length).toBe(1);
  await video.evaluate((v: HTMLVideoElement) => { v.currentTime = 20; });
  await expect.poll(async () => (await service.from("lesson_progress").select("position_seconds").eq("user_id", user.id).single()).data?.position_seconds).toBe(20);
  await page.reload();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThanOrEqual(20);
});

test("un membre supprime son compte ; seule la trace comptable reste", async ({ page }) => {
  const c = await makeContent();
  const [user, admin] = await Promise.all([makeUser(), makeUser("admin")]);
  const base = { user_id: user.id, email: user.email, offer_name: "Offre", product_ids: [c.product.id], amount_cents: 9700, currency: "eur" };
  const paid = await ok(service.from("orders").insert({ ...base, status: "paid" }).select().single());
  const expired = await ok(service.from("orders").insert({ ...base, status: "expired" }).select().single());
  await ok(service.from("payments").insert({ order_id: paid.id, user_id: user.id, stripe_payment_intent_id: `pi_${paid.id}`, amount_cents: 9700, currency: "eur" }).select());
  await ok(service.from("user_entitlements").insert({ user_id: user.id, product_id: c.product.id, order_id: paid.id }).select());
  await ok(admin.client.rpc("admin_set_access", { p_user: user.id, p_product: c.product.id, p_granted: true }));
  await ok(user.client.from("lesson_progress").insert({ user_id: user.id, lesson_id: c.preview.id, status: "completed" }).select());

  await signIn(page, user.email, "/espace/profil");
  await page.getByText("Supprimer mon compte", { exact: true }).click();
  await page.getByLabel("Ton mot de passe actuel").fill("mauvais-mot-de-passe");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Supprimer définitivement" }).click();
  await expect(page.getByText("Mot de passe incorrect.")).toBeVisible();
  await page.getByLabel("Ton mot de passe actuel").fill(PASSWORD);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Supprimer définitivement" }).click();
  await expect(page.getByText("Ton compte a été supprimé.")).toBeVisible();
  await page.goto("/espace");
  await expect(page).toHaveURL(/connexion/);

  expect((await service.auth.admin.getUserById(user.id)).data.user).toBeNull();
  for (const t of ["lesson_progress", "user_entitlements"] as const) expect(await ok(service.from(t).select("*").eq("user_id", user.id))).toEqual([]);
  const orders = await ok(service.from("orders").select("id, user_id, email").in("id", [paid.id, expired.id]));
  expect(orders).toEqual([{ id: paid.id, user_id: null, email: user.email }]);
  const logs = await ok(service.from("activity_logs").select("label").eq("entity_id", user.id));
  expect(logs.length).toBeGreaterThan(1);
  expect(logs.every((l) => l.label === "Compte supprimé")).toBe(true);
});

test("un administrateur importe des fichiers Markdown après aperçu, et supprime un membre", async ({ page }) => {
  const s = crypto.randomUUID().slice(0, 8);
  const [admin, member] = await Promise.all([makeUser("admin"), makeUser()]);
  await signIn(page, admin.email, "/admin/import");
  const md = (name: string, text: string) => ({ name, mimeType: "text/markdown", buffer: Buffer.from(text) });
  const course = `---\ntype: formation\ntitre: Importée ${s}\nacces: membres\n---\n# Module A\n## Chapitre A\nTexte importé\n`;
  const input = page.locator("input[type=file]");
  await input.setInputFiles([md("cours.md", course), md("faux.md", "# sans en-tête")]);
  await expect(page.getByText("À ajouter : 1 module, 1 chapitre.")).toBeVisible();
  await expect(page.getByText("Le fichier doit commencer par un en-tête")).toBeVisible();
  expect(await ok(service.from("courses").select("id").eq("slug", `importee-${s}`))).toEqual([]); // l'aperçu n'écrit rien
  await page.getByRole("button", { name: "Importer 1 fichier" }).click();
  await expect(page.getByText("1 module ajouté, 1 chapitre ajouté")).toBeVisible();
  await input.setInputFiles([md("cours.md", course)]);
  await expect(page.getByText("1 module déjà présent : ignoré.")).toBeVisible();

  await page.goto("/admin/contenus");
  await page.getByLabel("Mentions légales").fill("Éditeur : [À COMPLÉTER : nom]");
  await page.getByRole("button", { name: /Enregistrer/ }).first().click();
  await expect(page.getByText("Un texte contient encore")).toBeVisible();

  await page.goto(`/admin/utilisateurs/${admin.id}`);
  await expect(page.getByRole("heading", { name: "Rôle" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Supprimer ce compte" })).toHaveCount(0);
  await page.goto(`/admin/utilisateurs/${member.id}`);
  await page.getByRole("button", { name: "Supprimer ce compte" }).click();
  await page.getByRole("button", { name: "Supprimer définitivement" }).click();
  await page.waitForURL("/admin/utilisateurs");
  expect((await service.auth.admin.getUserById(member.id)).data.user).toBeNull();
  const [log] = await ok(service.from("activity_logs").select("actor_id").eq("action", "account.deleted").eq("entity_id", member.id));
  expect(log.actor_id).toBe(admin.id);
});
