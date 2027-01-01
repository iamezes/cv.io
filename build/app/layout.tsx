import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: "BUILD — Construis ton business avec l'IA", template: "%s — BUILD" },
  description: "Formations, skills et workflows pour faire de l'IA un service que des entreprises paient.",
  openGraph: { siteName: "BUILD", locale: "fr_FR", type: "website" },
};
export const viewport: Viewport = { themeColor: "#050806" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
