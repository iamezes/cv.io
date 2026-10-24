import { HouseholdForm, PreferencesForm } from "@/components/HouseholdForms";
import { InviteForm, RemoveMember, RevokeInvitation, RoleSelect } from "@/components/MemberForms";
import { Badge, Notice, PageHeader, PremiumLink } from "@/components/ui";
import { getDb } from "@/db";
import { ROLE_LABELS, hasRole } from "@/lib/server/access";
import { loadIngredients } from "@/lib/server/services/catalog";
import { getEntitlements } from "@/lib/server/services/entitlements";
import { getHousehold, getPreferences, listMembers, listPendingInvitations, listUserHouseholds } from "@/lib/server/services/households";
import { requireHouseholdCtx } from "@/lib/server/session";
import { pickerIngredients } from "@/lib/server/view";
import { switchHouseholdAction } from "./actions";

export const metadata = { title: "Mon foyer" };

export default async function HouseholdPage() {
  const ctx = await requireHouseholdCtx();
  const [household, prefs, members, invitations, ent, ingredients, myHouseholds] = await Promise.all([
    getHousehold(ctx),
    getPreferences(ctx),
    listMembers(ctx),
    listPendingInvitations(ctx),
    getEntitlements(getDb(), ctx.householdId),
    loadIngredients(getDb()),
    listUserHouseholds(getDb(), ctx.userId),
  ]);
  const isOwner = ctx.role === "owner";
  const canEdit = hasRole(ctx.role, "editor");
  const seats = members.length + invitations.length;

  return (
    <div className="space-y-6">
      <PageHeader title="Mon foyer" subtitle={`Votre rôle : ${ROLE_LABELS[ctx.role]}`} />

      {myHouseholds.length > 1 ? (
        <section className="card">
          <h2 className="mb-2 text-lg font-bold">Changer de foyer</h2>
          <form action={switchHouseholdAction} className="flex flex-wrap gap-2">
            <label htmlFor="switch" className="sr-only">
              Foyer
            </label>
            <select id="switch" name="householdId" defaultValue={ctx.householdId} className="field max-w-xs">
              {myHouseholds.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </select>
            <button className="btn-secondary">Changer</button>
          </form>
        </section>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card" aria-labelledby="titre-foyer">
          <h2 id="titre-foyer" className="mb-4 text-lg font-bold">
            Composition et budget
          </h2>
          <HouseholdForm values={household} disabled={!canEdit} />
        </section>
        <section className="card" aria-labelledby="titre-prefs">
          <h2 id="titre-prefs" className="mb-4 text-lg font-bold">
            Préférences alimentaires
          </h2>
          <PreferencesForm values={prefs} ingredients={pickerIngredients(ingredients)} disabled={!canEdit} />
        </section>
      </div>

      <section className="card" aria-labelledby="titre-membres">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="titre-membres" className="text-lg font-bold">
            Membres du foyer
          </h2>
          <Badge tone={seats >= ent.maxMembers ? "honey" : "neutral"}>
            {seats} / {ent.maxMembers} places
          </Badge>
        </div>
        <ul className="divide-y divide-line">
          {members.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft font-bold text-brand-strong" aria-hidden="true">
                {m.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  {m.name} {m.userId === ctx.userId ? <span className="text-sm font-normal text-muted">(vous)</span> : null}
                </span>
                <span className="block truncate text-sm text-muted">{m.email}</span>
              </span>
              {m.role === "owner" ? (
                <Badge tone="brand">Responsable</Badge>
              ) : isOwner ? (
                <>
                  <RoleSelect memberId={m.id} role={m.role} />
                  <RemoveMember memberId={m.id} self={false} label="Retirer" />
                </>
              ) : (
                <>
                  <Badge>{m.role === "editor" ? "Membre" : "Courses uniquement"}</Badge>
                  {m.userId === ctx.userId ? <RemoveMember memberId={m.id} self label="Quitter le foyer" /> : null}
                </>
              )}
            </li>
          ))}
          {invitations.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sand text-muted" aria-hidden="true">
                ✉
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{i.email}</span>
                <span className="text-sm text-muted">Invitation en attente · {i.role === "editor" ? "membre" : "courses uniquement"}</span>
              </span>
              {isOwner ? <RevokeInvitation id={i.id} /> : null}
            </li>
          ))}
        </ul>
        {isOwner ? (
          <div className="mt-4 border-t border-line pt-4">
            <h3 className="mb-2 font-bold">Inviter quelqu'un</h3>
            {seats >= ent.maxMembers ? (
              <Notice>
                {ent.premium ? "Votre foyer a atteint le nombre maximal de membres." : (
                  <>
                    L'offre gratuite permet {ent.maxMembers} membres. <PremiumLink>Passez à Premium</PremiumLink> pour inviter jusqu'à 8 personnes.
                  </>
                )}
              </Notice>
            ) : (
              <InviteForm disabled={false} />
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
