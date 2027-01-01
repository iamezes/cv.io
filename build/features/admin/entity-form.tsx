"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { FormMessage } from "@/components/form";
import { saveEntity } from "./actions";
import type { Entity } from "./entities";
import { FieldInput } from "./fields";

type Props = {
  entityKey: string; entity: Entity; id: string | null; parentId: string | null; values: Record<string, unknown>;
  relations: Record<string, { id: string; name: string }[]>; offerProducts?: string[];
};

export function EntityForm({ entityKey, entity, id, parentId, values, relations, offerProducts }: Props) {
  const [state, action, pending] = useActionState(saveEntity.bind(null, entityKey, id, parentId), undefined);
  // Soumission manuelle : React réinitialiserait sinon les champs non contrôlés après l'action.
  const submit = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => action(data)); };
  return (
    <form onSubmit={submit} className="card space-y-6 p-6 sm:p-8">
      {entity.fields.map((f) => <FieldInput key={f.name} field={f} value={values[f.name]} options={f.relation && relations[f.relation]} />)}
      {entityKey === "offers" && (
        <fieldset><legend className="mb-3 font-medium">Droits ouverts par cette offre</legend><div className="space-y-3">
          {relations.products.map((p) => <label key={p.id} className="flex items-center gap-3"><input type="checkbox" name="products" value={p.id} defaultChecked={offerProducts?.includes(p.id)} className="check" />{p.name}</label>)}
        </div></fieldset>
      )}
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary">{pending ? "Enregistrement…" : id ? "Enregistrer" : "Créer"}</button>
    </form>
  );
}
