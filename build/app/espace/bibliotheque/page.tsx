import type { Metadata } from "next";
import { MemberLibrary } from "@/features/library/member-library";

export const metadata: Metadata = { title: "Bibliothèque IA" };

export default function LibraryPage() {
  return <MemberLibrary title="Bibliothèque IA" intro="Prompts, skills, agents, workflows et modèles, à copier ou à télécharger." />;
}
