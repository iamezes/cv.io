import { beforeAll, describe, expect, test } from "vitest";
import { anon, makeContent, makeUser, ok, service } from "../helpers";

let member: Awaited<ReturnType<typeof makeUser>>, other: typeof member, admin: typeof member;
let c: Awaited<ReturnType<typeof makeContent>>;
beforeAll(async () => {
  [member, other, admin, c] = await Promise.all([makeUser(), makeUser(), makeUser("admin"), makeContent()]);
});

describe("contenu payant", () => {
  test("un visiteur voit le programme et l'aperçu, pas le contenu payant ni les brouillons", async () => {
    const v = anon();
    const lessons = await ok(v.from("lessons").select("id").eq("module_id", c.module.id));
    expect(lessons.map((l) => l.id).sort()).toEqual([c.preview.id, c.lesson.id].sort());
    const contents = await ok(v.from("lesson_contents").select("lesson_id").in("lesson_id", [c.preview.id, c.lesson.id, c.draft.id]));
    expect(contents.map((l) => l.lesson_id)).toEqual([c.preview.id]);
    expect(await ok(v.from("resource_contents").select("*").eq("resource_id", c.resource.id))).toEqual([]);
  });

  test("un membre sans droit est bloqué, y compris pour progresser ou télécharger", async () => {
    expect(await ok(member.client.from("lesson_contents").select("*").eq("lesson_id", c.lesson.id))).toEqual([]);
    expect((await member.client.from("lesson_progress").insert({ user_id: member.id, lesson_id: c.lesson.id })).error).toBeTruthy();
    expect((await member.client.from("downloads").insert({ user_id: member.id, resource_id: c.resource.id })).error).toBeTruthy();
  });

  test("accorder puis révoquer un accès prend effet immédiatement", async () => {
    await ok(admin.client.rpc("admin_set_access", { p_user: other.id, p_product: c.product.id, p_granted: true }));
    expect(await ok(other.client.from("resource_contents").select("*").eq("resource_id", c.resource.id))).toHaveLength(1);
    expect(await ok(other.client.from("lesson_contents").select("*").eq("lesson_id", c.draft.id))).toEqual([]);
    await ok(admin.client.rpc("admin_set_access", { p_user: other.id, p_product: c.product.id, p_granted: false }));
    expect(await ok(other.client.from("resource_contents").select("*").eq("resource_id", c.resource.id))).toEqual([]);
  });
});

describe("élévation de privilèges", () => {
  test("un membre ne peut changer ni son rôle ni ses droits", async () => {
    expect((await member.client.from("profiles").update({ role_id: "admin" }).eq("id", member.id)).error).toBeTruthy();
    expect((await member.client.rpc("admin_set_role", { p_user: member.id, p_role: "admin" })).error?.code).toBe("42501");
    expect((await member.client.rpc("admin_set_access", { p_user: member.id, p_product: c.product.id, p_granted: true })).error?.code).toBe("42501");
    expect((await member.client.from("user_entitlements").insert({ user_id: member.id, product_id: c.product.id })).error).toBeTruthy();
    expect((await member.client.rpc("admin_stats")).error).toBeTruthy();
    expect((await service.from("profiles").select("role_id").eq("id", member.id).single()).data?.role_id).toBe("member");
  });

  test("un membre ne peut pas appeler les fonctions de paiement ni créer une commande", async () => {
    const args = { p_event: "x", p_order: crypto.randomUUID(), p_session: "x", p_intent: "x", p_amount: 1, p_currency: "eur", p_receipt: "" };
    expect((await member.client.rpc("fulfill_order", args)).error).toBeTruthy();
    expect((await member.client.rpc("record_refund", { p_intent: "x", p_refunded: 1 })).error).toBeTruthy();
    expect((await member.client.rpc("record_dispute", { p_intent: "x", p_dispute: "x", p_status: "won", p_amount: 1 })).error).toBeTruthy();
    expect((await member.client.from("orders").insert({ user_id: member.id, email: "x", offer_name: "x", product_ids: [], amount_cents: 0, currency: "eur", status: "paid" })).error).toBeTruthy();
  });

  test("un membre n'écrit pas dans les contenus et ne dépose pas de fichier", async () => {
    await member.client.from("offers").update({ price_cents: 50 }).eq("id", c.offer.id);
    expect((await service.from("offers").select("price_cents").eq("id", c.offer.id).single()).data?.price_cents).toBe(9700);
    expect((await member.client.from("faqs").insert({ category: "acces", question: "q", answer: "a" })).error).toBeTruthy();
    expect((await member.client.storage.from("private").upload(`x/${c.s}.txt`, "x")).error).toBeTruthy();
    expect((await member.client.storage.from("media").upload(`x/${c.s}.png`, "x", { contentType: "image/png" })).error).toBeTruthy();
  });

  test("les fichiers privés ne sont pas lisibles directement", async () => {
    await service.storage.from("private").upload(`t/${c.s}.txt`, "secret");
    expect((await member.client.storage.from("private").download(`t/${c.s}.txt`)).error).toBeTruthy();
    expect((await member.client.storage.from("private").createSignedUrl(`t/${c.s}.txt`, 60)).error).toBeTruthy();
  });
});

describe("cloisonnement entre membres", () => {
  test("profils, progression, favoris et journaux", async () => {
    await ok(other.client.from("lesson_progress").upsert({ user_id: other.id, lesson_id: c.preview.id, status: "completed" }).select());
    await ok(other.client.from("user_favorites").insert({ user_id: other.id, resource_id: c.resource.id }).select());
    expect(await ok(member.client.from("profiles").select("id"))).toEqual([{ id: member.id }]);
    for (const t of ["lesson_progress", "user_favorites", "orders", "payments", "user_entitlements", "activity_logs"] as const)
      expect(await ok(member.client.from(t).select("*"))).toEqual([]);
    expect(await ok(member.client.rpc("course_progress", { p_user: other.id }))).toEqual([]);
    expect((await member.client.from("lesson_progress").insert({ user_id: other.id, lesson_id: c.preview.id })).error).toBeTruthy();
  });

  test("rouvrir une leçon terminée ne la repasse pas en cours", async () => {
    await ok(other.client.from("lesson_progress").upsert({ user_id: other.id, lesson_id: c.preview.id, status: "in_progress", position_seconds: 12 }).select());
    const p = await ok(service.from("lesson_progress").select("*").eq("user_id", other.id).eq("lesson_id", c.preview.id).single());
    expect(p).toMatchObject({ status: "completed", position_seconds: 12 });
    const row = (await ok(other.client.rpc("course_progress", { p_user: other.id }))).find((r) => r.course_id === c.course.id);
    expect(row).toMatchObject({ total: 2, completed: 1, last_lesson_id: c.preview.id });
  });
});

test("les écritures administrateur sont journalisées avec leur auteur", async () => {
  const faq = await ok(admin.client.from("faqs").insert({ category: "acces", question: `Q ${c.s}`, answer: "a" }).select().single());
  await ok(admin.client.from("faqs").update({ answer: "b" }).eq("id", faq.id).select());
  await ok(admin.client.from("faqs").delete().eq("id", faq.id).select());
  const logs = await ok(service.from("activity_logs").select("*").eq("entity_id", faq.id).order("id"));
  expect(logs.map((l) => l.action)).toEqual(["insert", "update", "delete"]);
  expect(logs.every((l) => l.actor_id === admin.id && l.is_admin)).toBe(true);
});

test("un témoignage sans consentement ne peut pas être publié", async () => {
  expect((await admin.client.from("testimonials").insert({ author: "A", content: "B", is_published: true })).error).toBeTruthy();
});
