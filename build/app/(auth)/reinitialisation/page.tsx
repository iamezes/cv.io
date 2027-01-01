import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PasswordForm } from "@/features/auth/forms";
import { getUser } from "@/services/auth";

export const metadata: Metadata = { title: "Nouveau mot de passe" };

export default async function Reset() {
  if (!(await getUser())) redirect("/mot-de-passe-oublie");
  return <><h1 className="title-md mb-7">Choisis un nouveau mot de passe.</h1><PasswordForm continueTo="/espace" /></>;
}
