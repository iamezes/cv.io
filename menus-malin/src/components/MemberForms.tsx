"use client";

import { Copy } from "lucide-react";
import { useActionState } from "react";
import { inviteAction, removeMemberAction, revokeInvitationAction, updateRoleAction } from "@/app/(app)/foyer/actions";
import { ActionForm, FormMessage } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";

export function InviteForm({ disabled }: { disabled: boolean }) {
  const [state, action] = useActionState(inviteAction, null);
  const url = state?.data?.url as string | undefined;
  return (
    <form action={action} className="space-y-3">
      <fieldset disabled={disabled} className="grid gap-3 sm:grid-cols-[2fr_1.4fr_auto] sm:items-end">
        <div>
          <label htmlFor="invite-email" className="label">
            Adresse e-mail
          </label>
          <input id="invite-email" name="email" type="email" required className="field" />
        </div>
        <div>
          <label htmlFor="invite-role" className="label">
            Accès
          </label>
          <select id="invite-role" name="role" className="field" defaultValue="editor">
            <option value="editor">Membre : planning, placard, courses</option>
            <option value="shopper">Courses uniquement : consulter et cocher</option>
          </select>
        </div>
        <SubmitButton pendingLabel="Invitation…">Inviter</SubmitButton>
      </fieldset>
      <FormMessage state={state} />
      {url ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-sand p-3">
          <code className="min-w-0 flex-1 break-all text-sm">{url}</code>
          <button type="button" className="btn-secondary btn-sm" onClick={() => navigator.clipboard?.writeText(url)}>
            <Copy className="h-4 w-4" aria-hidden="true" /> Copier
          </button>
        </div>
      ) : null}
    </form>
  );
}

export function RoleSelect({ memberId, role }: { memberId: string; role: string }) {
  return (
    <ActionForm action={updateRoleAction} showSuccess={false}>
      <input type="hidden" name="memberId" value={memberId} />
      <label htmlFor={`role-${memberId}`} className="sr-only">
        Rôle
      </label>
      <select id={`role-${memberId}`} name="role" defaultValue={role} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm" onChange={(e) => e.currentTarget.form?.requestSubmit()}>
        <option value="editor">Membre</option>
        <option value="shopper">Courses uniquement</option>
      </select>
    </ActionForm>
  );
}

export function RemoveMember({ memberId, self, label }: { memberId: string; self: boolean; label: string }) {
  return (
    <ActionForm action={removeMemberAction} showSuccess={false}>
      <input type="hidden" name="memberId" value={memberId} />
      <input type="hidden" name="self" value={self ? "1" : "0"} />
      <SubmitButton className="btn-ghost btn-sm text-danger" pendingLabel="…">
        {label}
      </SubmitButton>
    </ActionForm>
  );
}

export function RevokeInvitation({ id }: { id: string }) {
  return (
    <ActionForm action={revokeInvitationAction} showSuccess={false}>
      <input type="hidden" name="id" value={id} />
      <SubmitButton className="btn-ghost btn-sm text-danger" pendingLabel="…">
        Annuler
      </SubmitButton>
    </ActionForm>
  );
}
