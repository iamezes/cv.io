import nodemailer, { type Transporter } from "nodemailer";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

let transporter: Transporter | null | undefined;

function getTransporter(): Transporter | null {
  if (transporter !== undefined) return transporter;
  const url = process.env.SMTP_URL;
  transporter = url ? nodemailer.createTransport(url) : null;
  return transporter;
}

export function emailConfigured(): boolean {
  return Boolean(process.env.SMTP_URL);
}

/**
 * Envoie un e-mail via SMTP. Sans configuration SMTP, le message est écrit dans les
 * journaux du serveur (développement) et la fonction indique qu'il n'a pas été envoyé.
 */
export async function sendEmail(message: EmailMessage): Promise<{ delivered: boolean }> {
  const t = getTransporter();
  if (!t) {
    if (process.env.NODE_ENV !== "test") {
      console.info(`[e-mail non envoyé : SMTP non configuré] À : ${message.to}\nObjet : ${message.subject}\n${message.text}`);
    }
    return { delivered: false };
  }
  await t.sendMail({
    from: process.env.EMAIL_FROM ?? "Menus Malin <no-reply@menus-malin.fr>",
    to: message.to,
    subject: message.subject,
    text: message.text,
  });
  return { delivered: true };
}

export function appUrl(path = ""): string {
  const base = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${base}${path}`;
}
