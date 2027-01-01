/** Textes publics modifiables dans /admin/contenus. La base prime ; ces valeurs servent de départ. */
export type Setting = { key: string; label: string; type: "text" | "textarea" | "markdown"; group: string; value: string; help?: string };

export const settings = [
  { key: "hero_line", group: "Accueil", label: "Titre, première ligne", type: "text", value: "L'IA va changer le monde.", help: "Le mot « monde » est remplacé par la planète." },
  { key: "hero_accent", group: "Accueil", label: "Titre, ligne en vert", type: "text", value: "Fais-en un vrai levier business." },
  { key: "hero_text", group: "Accueil", label: "Texte d'introduction", type: "textarea", value: "Tout change chaque semaine. Apprends à en faire un service que des entreprises paient, à partir de ce que tu sais faire." },
  { key: "hero_note", group: "Accueil", label: "Mention sous les boutons", type: "text", value: "Le compte et les ressources en accès libre sont gratuits. La formation est payante." },
  { key: "tagline", group: "Général", label: "Signature", type: "text", value: "Construis ton business avec l'IA." },
  { key: "contact_email", group: "Général", label: "Email de contact", type: "text", value: "contact@orsayn.fr" },
  { key: "youtube_url", group: "Général", label: "Chaîne YouTube", type: "text", value: "https://www.youtube.com/channel/UCshSWqv8V_H0w2N4Jq9WpmA" },
  { key: "methode", group: "Pages", label: "Page Méthode, texte complémentaire", type: "markdown", value: "" },
  { key: "mentions_legales", group: "Pages légales", label: "Mentions légales", type: "markdown", value: "" },
  { key: "cgv", group: "Pages légales", label: "Conditions générales de vente", type: "markdown", value: "" },
  { key: "confidentialite", group: "Pages légales", label: "Politique de confidentialité", type: "markdown", value: "" },
  { key: "cookies", group: "Pages légales", label: "Cookies", type: "markdown", value: "" },
] as const satisfies Setting[];

export type SettingKey = (typeof settings)[number]["key"];
