import type { Metadata } from "next";
import { ArrowLeft, BadgeEuro, BookOpen, ChartColumn, CircleHelp, FileText, FileInput, Folder, GraduationCap, KeyRound, LayoutDashboard, MessageSquareQuote, Receipt, ScrollText, Sparkles, Trash2, Users } from "lucide-react";
import { Shell } from "@/components/shell";
import { requireAdmin } from "@/services/auth";

export const metadata: Metadata = { title: { default: "Administration", template: "%s — Administration BUILD" }, robots: { index: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireAdmin();
  return (
    <Shell label="Administration" home="/admin" email={user.email} groups={[
      { items: [
        { href: "/admin", label: "Vue d'ensemble", icon: <LayoutDashboard />, exact: true },
        { href: "/admin/statistiques", label: "Statistiques", icon: <ChartColumn /> },
        { href: "/admin/utilisateurs", label: "Utilisateurs", icon: <Users /> },
      ] },
      { title: "Contenu", items: [
        { href: "/admin/formations", label: "Formations", icon: <GraduationCap /> },
        { href: "/admin/ressources", label: "Ressources", icon: <BookOpen /> },
        { href: "/admin/categories", label: "Catégories", icon: <Folder /> },
        { href: "/admin/import", label: "Importer", icon: <FileInput /> },
        { href: "/admin/fichiers", label: "Fichiers inutilisés", icon: <Trash2 /> },
      ] },
      { title: "Commerce", items: [
        { href: "/admin/offres", label: "Offres", icon: <BadgeEuro /> },
        { href: "/admin/droits", label: "Droits d'accès", icon: <KeyRound /> },
        { href: "/admin/commandes", label: "Commandes et paiements", icon: <Receipt /> },
      ] },
      { title: "Site public", items: [
        { href: "/admin/contenus", label: "Textes et paramètres", icon: <FileText /> },
        { href: "/admin/faq", label: "FAQ", icon: <CircleHelp /> },
        { href: "/admin/temoignages", label: "Témoignages", icon: <MessageSquareQuote /> },
        { href: "/admin/realisations", label: "Réalisations", icon: <Sparkles /> },
      ] },
      { items: [
        { href: "/admin/journal", label: "Journal", icon: <ScrollText /> },
        { href: "/espace", label: "Espace membre", icon: <ArrowLeft />, exact: true },
      ] },
    ]}>{children}</Shell>
  );
}
