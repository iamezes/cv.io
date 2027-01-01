import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Notice } from "@/components/ui";
import { SignInForm } from "@/features/auth/forms";
import { safeNext } from "@/lib/utils";
import { getUser } from "@/services/auth";

export const metadata: Metadata = { title: "Connexion" };

export default async function SignIn({ searchParams }: PageProps<"/connexion">) {
  const { next, erreur, compte } = await searchParams;
  if (await getUser()) redirect(safeNext(next));
  return (
    <>
      <h1 className="title-md mb-7">Connecte-toi à BUILD.</h1>
      {erreur === "lien" && <div className="mb-5"><Notice tone="error">Ce lien a expiré ou a déjà été utilisé. Connecte-toi, ou demande un nouveau lien.</Notice></div>}
      {compte === "supprime" && <div className="mb-5"><Notice tone="success">Ton compte a été supprimé.</Notice></div>}
      <SignInForm next={typeof next === "string" ? next : undefined} />
    </>
  );
}
