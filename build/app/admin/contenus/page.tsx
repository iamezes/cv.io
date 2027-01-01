import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { SettingsForm } from "@/features/admin/settings-form";
import { requireAdmin } from "@/services/auth";
import { getSettings } from "@/services/content";

export const metadata: Metadata = { title: "Textes et paramètres" };

export default async function Contents() {
  await requireAdmin();
  return <><PageHeader title="Textes et paramètres">Ce qui s&apos;affiche sur le site public, pages légales comprises.</PageHeader><SettingsForm values={await getSettings()} /></>;
}
