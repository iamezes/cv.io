import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Menus Malin",
    short_name: "Menus Malin",
    description: "Vos repas et vos courses selon votre budget et vos placards.",
    lang: "fr",
    start_url: "/tableau-de-bord",
    scope: "/",
    display: "standalone",
    background_color: "#fff8f0",
    theme_color: "#b94e27",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
    shortcuts: [
      { name: "Liste de courses", url: "/courses" },
      { name: "Planning", url: "/planning" },
      { name: "Placard", url: "/placard" },
    ],
  };
}
