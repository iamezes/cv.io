"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { type ActionState, str, toActionError } from "@/lib/server/action";
import { acceptInvitation } from "@/lib/server/services/households";
import { getSessionUser } from "@/lib/server/session";

export async function acceptInvitationAction(_: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const user = await getSessionUser();
    if (!user) return { ok: false, error: "Connectez-vous pour accepter l'invitation.", at: Date.now() };
    await acceptInvitation(getDb(), user, str(fd, "token"));
  } catch (err) {
    return toActionError(err);
  }
  revalidatePath("/", "layout");
  redirect("/tableau-de-bord");
}
