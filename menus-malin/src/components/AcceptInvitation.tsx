"use client";

import { useActionState } from "react";
import { acceptInvitationAction } from "@/app/(auth)/invitation/[token]/actions";
import { FormMessage } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";

export function AcceptInvitation({ token }: { token: string }) {
  const [state, action] = useActionState(acceptInvitationAction, null);
  return (
    <form action={action}>
      <input type="hidden" name="token" value={token} />
      <SubmitButton className="btn-primary w-full" pendingLabel="Un instant…">
        Rejoindre le foyer
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
