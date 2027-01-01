import { expect, test } from "vitest";
import type Stripe from "stripe";
import { runSql } from "./sql";
import { makeContent, makeUser, ok, service } from "../helpers";
import { parseImport } from "@/features/admin/import";
import { handleStripeEvent } from "@/services/payments";

const s = crypto.randomUUID().slice(0, 8);
const file = (modules: string) => parseImport(`---\ntype: formation\ntitre: Import ${s}\nacces: acheteurs\ndroit: formation-principale\n---\nIntro\n${modules}`).item as never;
const counts = async (id: string) => {
  const mods = await ok(service.from("course_modules").select("title, position, lessons(title, is_published, position, lesson_contents(body))").eq("course_id", id).order("position"));
  return mods;
};

test("import : création, complément sans doublon, publication maîtrisée, tout ou rien", async () => {
  const admin = await makeUser("admin");
  const first = (await ok(admin.client.rpc("admin_import_course", { p_course: file("# Un\n## A\ntexte A\n## B\ntexte B") }))) as { id: string };
  expect(first).toMatchObject({ created: true, modules: 1, lessons: 2 });
  const course = await ok(service.from("courses").select("is_published, product_id, description").eq("id", first.id).single());
  expect(course).toMatchObject({ is_published: false, description: "Intro" });
  expect(course.product_id).toBeTruthy();
  expect((await counts(first.id))[0].lessons.every((l) => l.is_published)).toBe(true);

  // Formation publiée : les ajouts restent en brouillon par défaut.
  await ok(service.from("courses").update({ is_published: true }).eq("id", first.id).select());
  expect(await ok(admin.client.rpc("admin_import_course", { p_course: file("# un\n## Z\nx\n# Deux\n## C\ntexte C") }))).toMatchObject({ created: false, modules: 1, lessons: 1 });
  const mods = await counts(first.id);
  expect(mods.map((m) => [m.title, m.position])).toEqual([["Un", 1], ["Deux", 2]]);
  expect(mods[1].lessons).toMatchObject([{ title: "C", is_published: false, lesson_contents: { body: "texte C" } }]);
  await ok(admin.client.rpc("admin_import_course", { p_course: file("# Trois\n## D\nx"), p_publish: true }));
  expect((await counts(first.id))[2].lessons[0].is_published).toBe(true);

  const broken = structuredClone(file("# Quatre\n## E\nx\n## F\nx")) as { modules: { lessons: { duration: number }[] }[] };
  broken.modules[0].lessons[1].duration = -1;
  expect((await admin.client.rpc("admin_import_course", { p_course: broken as never })).error).toBeTruthy();
  expect(await counts(first.id)).toHaveLength(3);
});

test("un membre ne peut ni importer, ni lister les fichiers", async () => {
  const member = await makeUser();
  expect((await member.client.rpc("admin_import_course", { p_course: file("# M\n## C\nx") })).error).toBeTruthy();
  expect((await member.client.rpc("admin_import_resource", { p_resource: {} })).error).toBeTruthy();
  expect((await member.client.rpc("admin_orphan_files")).error).toBeTruthy();
});

test("seuls les fichiers anciens et cités nulle part sont proposés au nettoyage", async () => {
  const [admin, c] = await Promise.all([makeUser("admin"), makeContent()]);
  const path = (n: string) => `2026/${crypto.randomUUID()}-${n}.txt`;
  const p = { orphan: path("orphelin"), video: path("video"), body: path("texte"), recent: path("recent"), manual: `manuel-${s}.txt` };
  for (const name of Object.values(p)) await ok(service.storage.from("private").upload(name, new Blob(["x"]), { contentType: "text/plain" }));
  await ok(service.from("lesson_contents").update({ video_path: p.video }).eq("lesson_id", c.lesson.id).select());
  await ok(service.from("site_settings").upsert({ key: `test-${s}`, value: `![x](https://x/${p.body})` }).select());
  const old = Object.values(p).filter((n) => n !== p.recent);
  runSql(`update storage.objects set created_at = now() - interval '2 days' where name in (${old.map((n) => `'${n}'`).join(",")})`);
  const found = (await ok(admin.client.rpc("admin_orphan_files"))).map((f) => f.path);
  expect(Object.entries(p).filter(([, n]) => found.includes(n)).map(([k]) => k)).toEqual(["orphan"]);
  await ok(service.from("site_settings").delete().eq("key", `test-${s}`).select());
  await ok(service.storage.from("private").remove(Object.values(p)));
});

test("achat : un seul email, avec le montant, le consentement et les CGV ; une panne SMTP ne bloque rien", async () => {
  const [user, c] = await Promise.all([makeUser(), makeContent()]);
  const buy = async (email: string) => {
    const session = `cs_${crypto.randomUUID()}`;
    const o = await ok(service.from("orders").insert({ user_id: user.id, email, offer_id: c.offer.id, offer_name: "Offre <b>", product_ids: [c.product.id], amount_cents: 9700, currency: "eur", stripe_session_id: session }).select().single());
    const event = { id: `evt_${o.id}`, type: "checkout.session.completed", data: { object: { id: session, metadata: { order_id: o.id }, payment_status: "paid", payment_intent: `pi_${o.id}`, amount_total: 9700, currency: "eur" } } } as unknown as Stripe.Event;
    return { o, event };
  };
  const first = await buy(user.email);
  expect(await handleStripeEvent(first.event)).toBe("fulfilled");
  expect(await handleStripeEvent(first.event)).toBe("duplicate");
  const box = "http://127.0.0.1:54324/api/v1";
  const list = await (await fetch(`${box}/search?query=${encodeURIComponent(`to:${user.email}`)}`)).json();
  expect(list.messages).toHaveLength(1);
  const mail = await (await fetch(`${box}/message/${list.messages[0].ID}`)).json();
  expect(mail.Text).toMatch(/97\s€/);
  expect(mail.Text).toContain("droit de rétractation");
  expect(mail.Text).toContain(first.o.id);
  expect(mail.HTML).not.toContain("<b>");

  const url = process.env.SMTP_URL;
  process.env.SMTP_URL = "smtp://127.0.0.1:1";
  const second = await buy(`autre-${user.email}`);
  expect(await handleStripeEvent(second.event)).toBe("fulfilled");
  process.env.SMTP_URL = url;
});
