import type { Metadata } from "next";

export const metadata: Metadata = { title: "Crédits photos" };
const credits = [
  ["Elon Musk", "photo de Gage Skidmore (2025)", "CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/deed.fr"],
  ["Mark Zuckerberg", "photo de la Maison-Blanche (2026)", "domaine public", ""],
  ["Sam Altman", "photo du cabinet du Premier ministre du Japon (2025)", "CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/deed.fr"],
  ["Dario Amodei", "photo de TechCrunch (2023)", "CC BY 2.0", "https://creativecommons.org/licenses/by/2.0/deed.fr"],
];

export default function Credits() {
  return (
    <div className="mx-auto w-[min(820px,calc(100%-40px))] pt-24 sm:pt-32">
      <h1 className="title-lg mb-8">Crédits photos</h1>
      <div className="prose-build">
        <p>Les portraits de la page d&apos;accueil accompagnent des citations publiques. Ils viennent de Wikimedia Commons et sont recadrés et réduits.</p>
        <ul>{credits.map(([name, by, licence, url]) => <li key={name}>{name} : {by}, {url ? <a href={url}>{licence}</a> : licence}.</li>)}</ul>
        <p>Ces personnes ne sont pas liées à BUILD et n&apos;en font pas la promotion.</p>
      </div>
    </div>
  );
}
