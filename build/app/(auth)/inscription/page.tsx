import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/features/auth/forms";
import { safeNext } from "@/lib/utils";
import { getUser } from "@/services/auth";

export const metadata: Metadata = { title: "Créer un compte" };

export default async function SignUp({ searchParams }: PageProps<"/inscription">) {
  const { next } = await searchParams;
  if (await getUser()) redirect(safeNext(next));
  return <><h1 className="title-md mb-7">Crée ton compte gratuit.</h1><SignUpForm next={typeof next === "string" ? next : undefined} /></>;
}
