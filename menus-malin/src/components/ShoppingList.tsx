"use client";

import { Check, Pencil, Share2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import { addItemAction, deleteItemAction, toggleItemAction, updateItemAction } from "@/app/(app)/courses/actions";
import { formatEuros } from "@/lib/domain/basket";
import { unitOptions } from "@/lib/domain/units";
import { ActionForm } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";

const UNIT_LABELS = Object.fromEntries(unitOptions().map((u) => [u.value, u.label]));

export interface ItemView {
  id: string;
  label: string;
  aisle: string;
  aisleLabel: string;
  quantity: number;
  unit: string;
  units: string[];
  quantityLabel: string;
  detail: string | null;
  costCents: number | null;
  checked: boolean;
  kind: "achat" | "a_verifier";
  isManual: boolean;
  userModified: boolean;
  priceSource: "estimation" | "foyer" | null;
}

export function ShoppingList({ listId, items, canEdit, readOnly }: { listId: string; items: ItemView[]; canEdit: boolean; readOnly: boolean }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useOptimistic(items, (state, update: { id: string; checked: boolean }) =>
    state.map((i) => (i.id === update.id ? { ...i, checked: update.checked } : i)),
  );
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [hideChecked, setHideChecked] = useState(false);

  // Liste partagée : rafraîchissement régulier pour voir ce que cochent les autres membres.
  useEffect(() => {
    if (readOnly) return;
    const tick = () => document.visibilityState === "visible" && navigator.onLine && router.refresh();
    const id = window.setInterval(tick, 15_000);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", tick);
    };
  }, [router, readOnly]);

  function toggle(item: ItemView) {
    setError(null);
    startTransition(async () => {
      setOptimistic({ id: item.id, checked: !item.checked });
      const res = await toggleItemAction(item.id, !item.checked);
      if (!res?.ok) setError(res?.error ?? "Impossible d'enregistrer. Vérifiez votre connexion.");
    });
  }

  const aisles = [...new Set(optimistic.map((i) => i.aisleLabel))];
  const done = optimistic.filter((i) => i.checked).length;
  const remainingCost = optimistic.filter((i) => !i.checked).reduce((s, i) => s + (i.costCents ?? 0), 0);

  async function share() {
    const text = aisles
      .map((a) => `${a}\n${optimistic.filter((i) => i.aisleLabel === a && !i.checked).map((i) => `- ${i.label}${i.quantityLabel ? ` : ${i.quantityLabel}` : ""}`).join("\n")}`)
      .filter((block) => block.includes("- "))
      .join("\n\n");
    const full = `Liste de courses Menus Malin\n\n${text}`;
    try {
      if (navigator.share) await navigator.share({ title: "Liste de courses", text: full });
      else {
        await navigator.clipboard.writeText(full);
        setError(null);
        alert("Liste copiée dans le presse-papiers.");
      }
    } catch {
      /* partage annulé */
    }
  }

  return (
    <div>
      <div className="sticky top-[61px] z-20 -mx-4 mb-4 border-b border-line bg-cream/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:rounded-2xl sm:border sm:bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-48 flex-1">
            <p className="text-sm font-semibold" aria-live="polite">
              {done} / {optimistic.length} articles dans le panier
            </p>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sand" role="progressbar" aria-valuemin={0} aria-valuemax={optimistic.length} aria-valuenow={done} aria-label="Progression des courses">
              <div className="h-full rounded-full bg-herb transition-all" style={{ width: `${optimistic.length ? (done / optimistic.length) * 100 : 0}%` }} />
            </div>
          </div>
          <p className="text-sm text-ink-soft">
            Reste ≈ <strong className="tabular-nums">{formatEuros(remainingCost)}</strong>
          </p>
          <div className="flex gap-1">
            <button type="button" className="btn-ghost btn-sm" onClick={() => setHideChecked((h) => !h)} aria-pressed={hideChecked}>
              {hideChecked ? "Tout afficher" : "Masquer cochés"}
            </button>
            <button type="button" className="btn-ghost btn-sm" onClick={share}>
              <Share2 className="h-4 w-4" aria-hidden="true" /> Partager
            </button>
          </div>
        </div>
        {error ? (
          <p className="mt-2 text-sm font-medium text-danger" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      <div className="space-y-5">
        {aisles.map((aisle) => {
          const list = optimistic.filter((i) => i.aisleLabel === aisle && (!hideChecked || !i.checked));
          if (list.length === 0) return null;
          return (
            <section key={aisle} aria-labelledby={`rayon-${aisle}`}>
              <h2 id={`rayon-${aisle}`} className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">
                {aisle}
              </h2>
              <ul className="card divide-y divide-line p-0 sm:p-0">
                {list.map((item) => (
                  <li key={item.id} className="px-3 py-2.5 sm:px-4">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={item.checked}
                        aria-label={`${item.label}${item.quantityLabel ? `, ${item.quantityLabel}` : ""}`}
                        disabled={readOnly}
                        onClick={() => toggle(item)}
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${item.checked ? "border-herb bg-herb text-white" : "border-line bg-white hover:border-herb"}`}
                      >
                        {item.checked ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                      </button>
                      <div className={`min-w-0 flex-1 ${item.checked ? "text-muted line-through" : ""}`}>
                        <p className="font-semibold">
                          {item.label}
                          {item.kind === "a_verifier" ? <span className="badge ml-2 bg-honey-soft text-honey no-underline">À vérifier</span> : null}
                          {item.isManual ? <span className="badge ml-2 bg-sand text-ink-soft">Ajout</span> : null}
                        </p>
                        {item.detail ? <p className="text-sm text-muted">{item.detail}</p> : null}
                      </div>
                      <div className="text-right">
                        <p className="tabular-nums font-semibold">{item.quantityLabel}</p>
                        {item.costCents !== null ? (
                          <p className="text-xs tabular-nums text-muted">
                            ≈ {formatEuros(item.costCents)}
                            {item.priceSource === "foyer" ? " · votre prix" : ""}
                          </p>
                        ) : null}
                      </div>
                      {canEdit && !readOnly ? (
                        <div className="flex">
                          <button type="button" className="btn-ghost btn-sm px-2" onClick={() => setEditing(editing === item.id ? null : item.id)} aria-expanded={editing === item.id} aria-label={`Modifier ${item.label}`}>
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <ActionForm action={deleteItemAction} showSuccess={false}>
                            <input type="hidden" name="itemId" value={item.id} />
                            <SubmitButton className="btn-ghost btn-sm px-2 text-danger" pendingLabel="…" ariaLabel={`Retirer ${item.label} (j'en ai déjà)`}>
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </SubmitButton>
                          </ActionForm>
                        </div>
                      ) : null}
                    </div>
                    {editing === item.id ? (
                      <ActionForm action={updateItemAction} className="mt-2 flex flex-wrap items-end gap-2 pl-11" onSuccess={() => setEditing(null)}>
                        <input type="hidden" name="itemId" value={item.id} />
                        {item.isManual ? (
                          <div>
                            <label className="label" htmlFor={`l-${item.id}`}>
                              Article
                            </label>
                            <input id={`l-${item.id}`} name="label" defaultValue={item.label} className="field" />
                          </div>
                        ) : null}
                        <div>
                          <label className="label" htmlFor={`q-${item.id}`}>
                            Quantité
                          </label>
                          <input id={`q-${item.id}`} name="quantity" type="text" defaultValue={item.quantity} className="field w-28" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" />
                        </div>
                        <div>
                          <label className="label" htmlFor={`u-${item.id}`}>
                            Unité
                          </label>
                          <select id={`u-${item.id}`} name="unit" defaultValue={item.unit} className="field">
                            {item.units.map((u) => (
                              <option key={u} value={u}>
                                {UNIT_LABELS[u]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <SubmitButton className="btn-secondary btn-sm">Enregistrer</SubmitButton>
                      </ActionForm>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      {!readOnly ? (
        <ActionForm action={addItemAction} resetOnSuccess className="card mt-6 grid gap-3 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
          <input type="hidden" name="listId" value={listId} />
          <div>
            <label htmlFor="new-label" className="label">
              Ajouter un article
            </label>
            <input id="new-label" name="label" required placeholder="Ex. éponges, café, fruits…" className="field" />
          </div>
          <div>
            <label htmlFor="new-qty" className="label">
              Quantité
            </label>
            <input id="new-qty" name="quantity" type="text" defaultValue={1} className="field" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" />
          </div>
          <div>
            <label htmlFor="new-unit" className="label">
              Unité
            </label>
            <select id="new-unit" name="unit" defaultValue="pc" className="field">
              {unitOptions().map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </select>
          </div>
          <SubmitButton pendingLabel="Ajout…">Ajouter</SubmitButton>
        </ActionForm>
      ) : null}
    </div>
  );
}
