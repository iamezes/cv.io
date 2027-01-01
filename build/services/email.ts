import "server-only";
import nodemailer from "nodemailer";
import { siteUrl } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDate, formatPrice } from "@/lib/utils";

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
type Mail = { to: string; subject: string; paragraphs: string[]; action: { label: string; href: string }; attachments?: { filename: string; content: string }[] };

/** N'échoue jamais : un email en panne ne doit bloquer ni une inscription, ni l'ouverture d'un accès payé. */
async function send({ to, subject, paragraphs, action, attachments }: Mail) {
  const { SMTP_URL, EMAIL_FROM } = process.env;
  if (!SMTP_URL || !EMAIL_FROM) {
    console.warn(`Email « ${subject} » non envoyé : SMTP_URL ou EMAIL_FROM manquant.`);
    return false;
  }
  try {
    const transport = nodemailer.createTransport({ url: SMTP_URL, connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 8000 });
    await transport.sendMail({
      from: EMAIL_FROM, to, subject, attachments,
      text: [...paragraphs, `${action.label} : ${action.href}`].join("\n\n"),
      html: `<!doctype html><html lang="fr"><body style="font-family:Arial,sans-serif;color:#111;line-height:1.5"><h1 style="font-size:20px">${escape(subject)}</h1>${paragraphs.map((p) => `<p>${escape(p)}</p>`).join("")}<p><a href="${escape(action.href)}">${escape(action.label)}</a></p></body></html>`,
    });
    return true;
  } catch (e) {
    console.error(`Email « ${subject} » non envoyé`, e);
    return false;
  }
}

export const sendWelcome = (to: string, name: string) =>
  send({
    to,
    subject: "Ton compte BUILD est prêt",
    paragraphs: [
      `Bonjour${name ? ` ${name}` : ""},`,
      "Ton adresse est confirmée. Tu peux consulter les ressources en accès libre, enregistrer tes favoris et suivre ta progression depuis ton espace.",
    ],
    action: { label: "Ouvrir mon espace", href: `${siteUrl()}/espace` },
  });

/** Confirmation de commande : rappelle le consentement à l'accès immédiat et joint les CGV en vigueur. */
export async function sendPurchase(orderId: string) {
  const db = createAdminClient();
  const [{ data: o, error }, { data: terms }] = await Promise.all([
    db.from("orders").select("id, email, offer_name, amount_cents, deducted_cents, currency, terms_accepted_at, paid_at").eq("id", orderId).single(),
    db.from("site_settings").select("value").eq("key", "cgv").maybeSingle(),
  ]);
  if (error) {
    console.error("Email d'achat", orderId, error.message);
    return false;
  }
  const deducted = o.deducted_cents ? `, après déduction de ${formatPrice(o.deducted_cents, o.currency)} déjà payés` : "";
  return send({
    to: o.email,
    subject: `Ton achat BUILD : ${o.offer_name}`,
    paragraphs: [
      "Ton paiement est confirmé et ton accès est ouvert.",
      `Offre : ${o.offer_name}. Montant payé : ${formatPrice(o.amount_cents, o.currency)}${deducted}. Date : ${formatDate(o.paid_at ?? o.terms_accepted_at, true)}. Commande : ${o.id}.`,
      `Le ${formatDate(o.terms_accepted_at, true)}, tu as demandé l'accès immédiat à ton contenu numérique et reconnu perdre ton droit de rétractation de 14 jours dès l'ouverture de cet accès.`,
      ...(terms?.value ? ["Les conditions générales de vente sont jointes à cet email."] : []),
    ],
    action: { label: "Voir mes achats", href: `${siteUrl()}/espace/achats` },
    attachments: terms?.value ? [{ filename: "conditions-generales-de-vente.txt", content: terms.value }] : undefined,
  });
}
