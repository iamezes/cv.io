import type { Metadata } from "next";
import { Award, BookOpen, Bot, CircleUser, Clock, Compass, GraduationCap, LayoutDashboard, Receipt, Settings, Star, Workflow } from "lucide-react";
import { Shell } from "@/components/shell";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/services/auth";

export const metadata: Metadata = { title: { default: "Mon espace", template: "%s — BUILD" }, robots: { index: false } };

export default async function MemberLayout({ children }: LayoutProps<"/espace">) {
  const user = await requireUser();
  await (await createClient()).rpc("touch_last_seen");
  return (
    <Shell label="Espace membre" home="/espace" email={user.email} groups={[
      { items: [
        { href: "/espace", label: "Tableau de bord", icon: <LayoutDashboard />, exact: true },
        { href: "/espace/formations", label: "Mes formations", icon: <GraduationCap /> },
        { href: "/espace/catalogue", label: "Catalogue", icon: <Compass /> },
      ] },
      { title: "Bibliothèque IA", items: [
        { href: "/espace/bibliotheque", label: "Toutes les ressources", icon: <BookOpen /> },
        { href: "/espace/categorie/skills", label: "Skills", icon: <Bot /> },
        { href: "/espace/categorie/workflows", label: "Workflows", icon: <Workflow /> },
        { href: "/espace/favoris", label: "Favoris", icon: <Star /> },
      ] },
      { title: "Mon compte", items: [
        { href: "/espace/progression", label: "Progression", icon: <Award /> },
        { href: "/espace/historique", label: "Historique", icon: <Clock /> },
        { href: "/espace/achats", label: "Achats", icon: <Receipt /> },
        { href: "/espace/profil", label: "Profil", icon: <CircleUser /> },
        ...(user.role_id === "admin" ? [{ href: "/admin", label: "Administration", icon: <Settings /> }] : []),
      ] },
    ]}>{children}</Shell>
  );
}
