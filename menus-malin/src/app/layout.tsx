import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Menus Malin — vos repas et vos courses selon votre budget", template: "%s · Menus Malin" },
  description:
    "Planifiez vos repas et vos courses selon votre budget, votre foyer et ce que vous avez déjà dans vos placards.",
  applicationName: "Menus Malin",
  appleWebApp: { capable: true, title: "Menus Malin", statusBarStyle: "default" },
  icons: { icon: "/icons/icon.svg", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#b94e27",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-dvh">
        <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
          Aller au contenu
        </a>
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
