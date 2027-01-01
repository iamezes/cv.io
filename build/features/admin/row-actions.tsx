"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { ConfirmModal } from "@/components/modal";
import type { FormState } from "@/lib/form";
import { deleteEntity, moveEntity, togglePublished } from "./actions";

type Props = { entityKey: string; id: string; name: string; published?: boolean; sortable?: boolean; first?: boolean; last?: boolean };

export function RowActions({ entityKey, id, name, published, sortable, first, last }: Props) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormState>();
  const run = (f: () => Promise<FormState>) => start(async () => setState(await f()));
  return (
    <div>
      <div className="flex items-center justify-end gap-1">
        {published !== undefined && <button type="button" disabled={pending} onClick={() => run(() => togglePublished(entityKey, id, !published))} aria-label={`${published ? "Dépublier" : "Publier"} ${name}`} className={`btn btn-sm ${published ? "btn-ghost" : "btn-accent"}`}>{published ? "Dépublier" : "Publier"}</button>}
        {sortable && <>
          <button type="button" aria-label={`Monter ${name}`} disabled={pending || first} onClick={() => run(() => moveEntity(entityKey, id, -1))} className="icon-btn"><ArrowUp size={18} /></button>
          <button type="button" aria-label={`Descendre ${name}`} disabled={pending || last} onClick={() => run(() => moveEntity(entityKey, id, 1))} className="icon-btn"><ArrowDown size={18} /></button>
        </>}
      </div>
      {state?.error && <p role="alert" className="mt-1 text-right text-sm text-danger">{state.error}</p>}
    </div>
  );
}

export function DeleteButton({ entityKey, id, name, back, warning }: { entityKey: string; id: string; name: string; back: string; warning?: string }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormState>();
  return (
    <div>
      <ConfirmModal trigger={<><Trash2 size={16} aria-hidden />{pending ? "Suppression…" : "Supprimer"}</>} title={`Supprimer « ${name} » ?`} confirmLabel="Supprimer définitivement" onConfirm={() => start(async () => setState(await deleteEntity(entityKey, id, back)))}>
        {warning ?? "Cette suppression est définitive."}
      </ConfirmModal>
      {state?.error && <p role="alert" className="mt-2 max-w-sm text-sm text-danger">{state.error}</p>}
    </div>
  );
}
