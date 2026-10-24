"use server";

import { redirect } from "next/navigation";
import { type ActionState, withHousehold } from "@/lib/server/action";
import { createCheckoutSession, createPortalSession } from "@/lib/server/services/billing";

export async function checkoutAction(_: ActionState, _fd: FormData): Promise<ActionState> {
  let url = "";
  const res = await withHousehold("owner", async (ctx, user) => {
    url = await createCheckoutSession(ctx, user.email);
  });
  if (!url) return res;
  redirect(url);
}

export async function portalAction(_: ActionState, _fd: FormData): Promise<ActionState> {
  let url = "";
  const res = await withHousehold("owner", async (ctx) => {
    url = await createPortalSession(ctx);
  });
  if (!url) return res;
  redirect(url);
}
