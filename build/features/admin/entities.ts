/**
 * Définition déclarative des contenus administrables. Le formulaire, la validation serveur
 * et les listes en découlent : ajouter un champ se fait ici et dans une migration.
 */
export type Field = {
  name: string;
  label: string;
  type: "text" | "slug" | "textarea" | "markdown" | "number" | "price" | "boolean" | "select" | "list" | "image" | "file" | "url";
  required?: boolean;
  help?: string;
  options?: { value: string; label: string }[];
  /** Options chargées depuis une table. */
  relation?: "products" | "resource_categories";
  /** Champ stocké dans la table de contenu protégée, et non dans les métadonnées publiques. */
  content?: boolean;
  accept?: string;
  initial?: string | boolean;
};

export type Entity = {
  table: string;
  singular: string;
  plural: string;
  feminine?: boolean;
  titleField: string;
  fields: Field[];
  parent?: { column: string; entity: string };
  contentTable?: { table: string; key: string };
  sortable?: boolean;
  path: string;
  intro?: string;
};

const published: Field = { name: "is_published", label: "Publié", type: "boolean", help: "Visible sur la plateforme." };
const slug: Field = { name: "slug", label: "Identifiant d'URL", type: "slug", help: "Laissez vide pour le générer depuis le titre." };
const access: Field[] = [
  {
    name: "access",
    label: "Conditions d'accès",
    type: "select",
    required: true,
    initial: "product",
    options: [
      { value: "public", label: "Public, sans compte" },
      { value: "member", label: "Tous les membres" },
      { value: "product", label: "Réservé aux acheteurs" },
    ],
  },
  { name: "product_id", label: "Droit d'accès requis", type: "select", relation: "products", help: "Obligatoire pour un contenu réservé aux acheteurs." },
];

export const entities = {
  courses: {
    table: "courses",
    singular: "formation",
    plural: "Formations",
    feminine: true,
    titleField: "title",
    sortable: true,
    path: "/admin/formations",
    fields: [
      { name: "title", label: "Titre", type: "text", required: true },
      slug,
      { name: "summary", label: "Résumé", type: "textarea", help: "Affiché dans le catalogue." },
      { name: "description", label: "Présentation", type: "markdown" },
      { name: "category", label: "Catégorie", type: "text" },
      { name: "skills", label: "Compétences abordées", type: "list", help: "Une par ligne." },
      { name: "image_url", label: "Illustration", type: "image" },
      ...access,
      published,
    ],
  },
  course_modules: {
    table: "course_modules",
    singular: "module",
    plural: "Modules",
    titleField: "title",
    sortable: true,
    parent: { column: "course_id", entity: "courses" },
    path: "/admin/modules",
    fields: [
      { name: "title", label: "Titre", type: "text", required: true },
      { name: "summary", label: "Résumé", type: "textarea" },
    ],
  },
  lessons: {
    table: "lessons",
    singular: "chapitre",
    plural: "Chapitres",
    titleField: "title",
    sortable: true,
    parent: { column: "module_id", entity: "course_modules" },
    contentTable: { table: "lesson_contents", key: "lesson_id" },
    path: "/admin/chapitres",
    fields: [
      { name: "title", label: "Titre", type: "text", required: true },
      { name: "duration_minutes", label: "Durée (minutes)", type: "number" },
      { name: "video_url", label: "Vidéo YouTube ou Vimeo", type: "url", content: true },
      { name: "video_path", label: "Ou fichier vidéo", type: "file", accept: "video/mp4,video/webm", content: true, help: "MP4 ou WebM. Prioritaire sur le lien." },
      { name: "body", label: "Contenu de la leçon", type: "markdown", content: true },
      { name: "is_preview", label: "Aperçu gratuit", type: "boolean", help: "Consultable sans acheter la formation." },
      published,
    ],
  },
  lesson_documents: {
    table: "lesson_documents",
    singular: "document",
    plural: "Documents associés",
    titleField: "title",
    sortable: true,
    parent: { column: "lesson_id", entity: "lessons" },
    path: "/admin/documents",
    fields: [
      { name: "title", label: "Titre", type: "text", required: true },
      { name: "file_path", label: "Fichier", type: "file", required: true },
    ],
  },
  resources: {
    table: "resources",
    singular: "ressource",
    plural: "Ressources",
    feminine: true,
    titleField: "name",
    contentTable: { table: "resource_contents", key: "resource_id" },
    path: "/admin/ressources",
    fields: [
      { name: "name", label: "Nom", type: "text", required: true },
      slug,
      { name: "description", label: "Description", type: "textarea" },
      { name: "category_id", label: "Catégorie", type: "select", relation: "resource_categories", required: true },
      {
        name: "difficulty",
        label: "Niveau",
        type: "select",
        required: true,
        initial: "debutant",
        options: [
          { value: "debutant", label: "Débutant" },
          { value: "intermediaire", label: "Intermédiaire" },
          { value: "avance", label: "Avancé" },
        ],
      },
      { name: "tags", label: "Tags", type: "list", help: "Un par ligne." },
      { name: "image_url", label: "Image", type: "image" },
      { name: "content", label: "Contenu", type: "markdown", content: true, help: "Texte copié par le bouton « Copier »." },
      { name: "instructions", label: "Instructions", type: "markdown", content: true },
      { name: "file_path", label: "Fichier à télécharger", type: "file", content: true },
      ...access,
      { name: "allow_share", label: "Partage autorisé", type: "boolean", help: "Affiche un bouton de partage du lien. Les droits d'accès restent appliqués." },
      published,
    ],
  },
  resource_categories: {
    table: "resource_categories",
    singular: "catégorie",
    plural: "Catégories",
    feminine: true,
    titleField: "name",
    sortable: true,
    path: "/admin/categories",
    fields: [
      { name: "name", label: "Nom", type: "text", required: true },
      slug,
      { name: "description", label: "Description", type: "textarea" },
    ],
  },
  offers: {
    table: "offers",
    singular: "offre",
    plural: "Offres",
    feminine: true,
    titleField: "name",
    sortable: true,
    path: "/admin/offres",
    intro: "Le prix enregistré ici est celui affiché sur le site et débité par Stripe.",
    fields: [
      { name: "name", label: "Nom", type: "text", required: true },
      slug,
      { name: "price_cents", label: "Prix (€)", type: "price", required: true },
      { name: "tagline", label: "Accroche", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "benefits", label: "Avantages", type: "list", help: "Un par ligne." },
      { name: "is_highlighted", label: "Mettre en avant", type: "boolean" },
      { name: "deduct_previous", label: "Déduire l'achat précédent", type: "boolean", initial: true, help: "Un client qui possède une offre incluse ne paie que la différence." },
      published,
    ],
  },
  products: {
    table: "products",
    singular: "droit d'accès",
    plural: "Droits d'accès",
    titleField: "name",
    path: "/admin/droits",
    intro: "Une offre ouvre un ou plusieurs droits. Chaque formation ou ressource payante exige un droit.",
    fields: [
      { name: "name", label: "Nom", type: "text", required: true },
      slug,
      { name: "description", label: "Description", type: "textarea" },
    ],
  },
  faqs: {
    table: "faqs",
    singular: "question",
    plural: "Questions fréquentes",
    feminine: true,
    titleField: "question",
    sortable: true,
    path: "/admin/faq",
    fields: [
      { name: "question", label: "Question", type: "text", required: true },
      { name: "answer", label: "Réponse", type: "markdown", required: true },
      {
        name: "category",
        label: "Catégorie",
        type: "select",
        required: true,
        initial: "inscription",
        options: [
          { value: "inscription", label: "Inscription" },
          { value: "paiement", label: "Paiement" },
          { value: "formations", label: "Formations" },
          { value: "acces", label: "Accès" },
          { value: "ressources", label: "Ressources" },
          { value: "support", label: "Support" },
        ],
      },
      published,
    ],
  },
  testimonials: {
    table: "testimonials",
    singular: "témoignage",
    plural: "Témoignages",
    titleField: "author",
    sortable: true,
    path: "/admin/temoignages",
    fields: [
      { name: "author", label: "Auteur", type: "text", required: true },
      { name: "author_role", label: "Fonction", type: "text" },
      { name: "content", label: "Témoignage", type: "textarea", required: true },
      { name: "consent_confirmed", label: "Témoignage authentique, publié avec l'accord de son auteur", type: "boolean", help: "Indispensable pour publier." },
      published,
    ],
  },
  showcases: {
    table: "showcases",
    singular: "réalisation",
    plural: "Réalisations",
    feminine: true,
    titleField: "title",
    sortable: true,
    path: "/admin/realisations",
    fields: [
      { name: "title", label: "Titre", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea" },
      { name: "image_url", label: "Image", type: "image" },
      { name: "link_url", label: "Lien", type: "url" },
      published,
    ],
  },
} satisfies Record<string, Entity>;

export type EntityKey = keyof typeof entities;
export const getEntity = (key: string): Entity | undefined =>
  Object.hasOwn(entities, key) ? (entities as Record<string, Entity>)[key] : undefined;
