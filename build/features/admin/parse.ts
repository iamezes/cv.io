import { slugify } from "@/lib/utils";
import type { Entity, Field } from "./entities";

type Values = Record<string, unknown>;

function parseField(field: Field, raw: FormDataEntryValue | null): unknown {
  const text = typeof raw === "string" ? raw.replace(/\r\n/g, "\n").trim() : "";
  const invalid = (why: string) => {
    throw new Error(`${field.label} : ${why}`);
  };
  if (field.type === "boolean") return raw === "on";
  if (field.type === "list") return [...new Set(text.split("\n").map((l) => l.trim()).filter(Boolean))];
  if (!text) {
    if (field.required) invalid("champ obligatoire.");
    return ["text", "textarea", "markdown"].includes(field.type) ? "" : null;
  }
  switch (field.type) {
    case "number": {
      if (!/^\d{1,6}$/.test(text) || +text < 1) invalid("indiquez un nombre entier positif.");
      return Number(text);
    }
    case "price": {
      const value = text.replace(",", ".").replace(/[\s€]/g, "");
      if (!/^\d{1,6}(\.\d{1,2})?$/.test(value)) invalid("indiquez un montant valide, par exemple 97 ou 97,50.");
      const cents = Math.round(Number(value) * 100);
      if (cents < 50) invalid("le minimum accepté par Stripe est 0,50 €.");
      return cents;
    }
    case "url":
    case "image":
      if (!/^https:\/\/\S+$/.test(text) && !(field.type === "image" && /^http:\/\/(127\.0\.0\.1|localhost):/.test(text)))
        invalid("l'adresse doit commencer par https://.");
      return text;
    case "slug": {
      const slug = slugify(text);
      if (!slug) invalid("identifiant invalide.");
      return slug;
    }
    case "select":
      if (field.options && !field.options.some((o) => o.value === text)) invalid("choix invalide.");
      return text;
    default:
      return text;
  }
}

/** Valide un formulaire d'après la définition de l'entité ; sépare métadonnées et contenu protégé. */
export function parseEntity(entity: Entity, form: FormData) {
  const main: Values = {};
  const content: Values = {};
  for (const field of entity.fields) (field.content ? content : main)[field.name] = parseField(field, form.get(field.name));
  if ("slug" in main && !main.slug) {
    main.slug = slugify(String(main[entity.titleField]));
    if (!main.slug) throw new Error("Identifiant d'URL : indiquez-en un.");
  }
  if (main.access === "product" && !main.product_id) throw new Error("Choisissez le droit d'accès requis.");
  if ("access" in main && main.access !== "product") main.product_id = null;
  if (entity.table === "testimonials" && main.is_published && !main.consent_confirmed)
    throw new Error("Confirmez l'authenticité du témoignage avant de le publier.");
  return { main, content };
}
