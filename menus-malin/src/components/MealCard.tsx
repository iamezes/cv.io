"use client";

import { ArrowRightLeft, ChefHat, Clock, Heart, Lock, LockOpen, RefreshCw, Shuffle, Undo2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import {
  cookedAction,
  favoriteAction,
  moveMealAction,
  removeSubstitutionAction,
  replaceMealAction,
  replacementOptionsAction,
  servingsAction,
  toggleLockAction,
} from "@/app/(app)/planning/actions";
import { formatEuros } from "@/lib/domain/basket";
import { ActionForm } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";

export interface MealView {
  id: string;
  date: string;
  slot: "dejeuner" | "diner";
  recipeId: string;
  title: string;
  emoji: string;
  servings: number;
  locked: boolean;
  cooked: boolean;
  totalMinutes: number;
  favorite: boolean;
  substitutions: { from: string; fromName: string; toName: string }[];
  removedOptional: string[];
}

interface Option {
  recipeId: string;
  title: string;
  emoji: string;
  deltaCents: number;
}

export function MealCard({ meal, positions, canEdit }: { meal: MealView; positions: { value: string; label: string }[]; canEdit: boolean }) {
  const [panel, setPanel] = useState<"none" | "replace" | "move">("none");
  const [options, setOptions] = useState<Option[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const slotLabel = meal.slot === "dejeuner" ? "Déjeuner" : "Dîner";

  function openReplace() {
    if (panel === "replace") return setPanel("none");
    setPanel("replace");
    setError(null);
    startTransition(async () => {
      const res = await replacementOptionsAction(meal.id);
      if (res?.ok) setOptions((res.data?.options as Option[]) ?? []);
      else setError(res?.error ?? "Impossible de charger les suggestions.");
    });
  }

  return (
    <article className={`rounded-2xl border bg-white p-3.5 ${meal.cooked ? "border-herb/40 opacity-80" : meal.locked ? "border-brand/40" : "border-line"}`} aria-label={`${slotLabel} : ${meal.title}`}>
      <div className="flex items-start gap-3">
        <span className="text-3xl leading-none" aria-hidden="true">
          {meal.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-muted">{slotLabel}</p>
          <Link href={`/recettes/${meal.recipeId}?portions=${meal.servings}&repas=${meal.id}`} className="font-bold leading-snug hover:text-brand hover:underline">
            {meal.title}
          </Link>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" /> {meal.totalMinutes} min
            </span>
            {meal.locked ? (
              <span className="badge bg-brand-soft text-brand-strong">
                <Lock className="h-3 w-3" aria-hidden="true" /> Verrouillé
              </span>
            ) : null}
            {meal.cooked ? <span className="badge bg-herb-soft text-herb">✓ Cuisiné</span> : null}
            {meal.favorite ? (
              <span className="badge bg-honey-soft text-honey">
                <Heart className="h-3 w-3" aria-hidden="true" /> Favori
              </span>
            ) : null}
          </p>
          {meal.substitutions.length > 0 ? (
            <ul className="mt-2 space-y-1 text-sm">
              {meal.substitutions.map((s) => (
                <li key={s.from} className="flex flex-wrap items-center gap-2 text-ink-soft">
                  <span>
                    {s.fromName} → <strong>{s.toName}</strong>
                  </span>
                  {canEdit && !meal.cooked ? (
                    <ActionForm action={removeSubstitutionAction} showSuccess={false}>
                      <input type="hidden" name="mealId" value={meal.id} />
                      <input type="hidden" name="from" value={s.from} />
                      <SubmitButton className="text-xs font-semibold text-brand underline" pendingLabel="…">
                        Annuler
                      </SubmitButton>
                    </ActionForm>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      {canEdit ? (
        <div className="mt-3 flex flex-wrap items-center gap-1 border-t border-line pt-2.5">
          {!meal.cooked ? (
            <>
              <button type="button" className="btn-ghost btn-sm" onClick={openReplace} aria-expanded={panel === "replace"}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" /> Remplacer
              </button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setPanel(panel === "move" ? "none" : "move")} aria-expanded={panel === "move"}>
                <ArrowRightLeft className="h-4 w-4" aria-hidden="true" /> Déplacer
              </button>
              <ActionForm action={toggleLockAction} showSuccess={false}>
                <input type="hidden" name="mealId" value={meal.id} />
                <input type="hidden" name="locked" value={meal.locked ? "0" : "1"} />
                <SubmitButton className="btn-ghost btn-sm" pendingLabel="…" ariaLabel={meal.locked ? `Déverrouiller ${meal.title}` : `Verrouiller ${meal.title}`}>
                  {meal.locked ? <LockOpen className="h-4 w-4" aria-hidden="true" /> : <Lock className="h-4 w-4" aria-hidden="true" />}
                  <span className="hidden sm:inline">{meal.locked ? "Déverrouiller" : "Verrouiller"}</span>
                </SubmitButton>
              </ActionForm>
            </>
          ) : null}
          <ActionForm action={favoriteAction} showSuccess={false}>
            <input type="hidden" name="recipeId" value={meal.recipeId} />
            <SubmitButton className={`btn-ghost btn-sm ${meal.favorite ? "text-honey" : ""}`} pendingLabel="…" ariaLabel={meal.favorite ? `Retirer ${meal.title} des favoris` : `Ajouter ${meal.title} aux favoris`}>
              <Heart className={`h-4 w-4 ${meal.favorite ? "fill-current" : ""}`} aria-hidden="true" />
            </SubmitButton>
          </ActionForm>
          <div className="ml-auto flex items-center gap-1">
            {!meal.cooked ? (
              <ActionForm action={servingsAction} showSuccess={false} className="flex items-center gap-1">
                <input type="hidden" name="mealId" value={meal.id} />
                <label htmlFor={`portions-${meal.id}`} className="sr-only">
                  Portions pour {meal.title}
                </label>
                <select
                  id={`portions-${meal.id}`}
                  name="servings"
                  defaultValue={meal.servings}
                  className="rounded-full border border-line bg-white px-2 py-1.5 text-sm"
                  onChange={(e) => e.currentTarget.form?.requestSubmit()}
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n} pers.
                    </option>
                  ))}
                </select>
              </ActionForm>
            ) : null}
            <ActionForm action={cookedAction}>
              <input type="hidden" name="mealId" value={meal.id} />
              <input type="hidden" name="undo" value={meal.cooked ? "1" : "0"} />
              <SubmitButton className={meal.cooked ? "btn-ghost btn-sm" : "btn-secondary btn-sm"} pendingLabel="…">
                {meal.cooked ? (
                  <>
                    <Undo2 className="h-4 w-4" aria-hidden="true" /> Annuler
                  </>
                ) : (
                  <>
                    <ChefHat className="h-4 w-4" aria-hidden="true" /> Cuisiné
                  </>
                )}
              </SubmitButton>
            </ActionForm>
          </div>
        </div>
      ) : null}

      {panel === "replace" ? (
        <div className="mt-3 rounded-xl bg-sand p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-sm font-bold">Par quoi remplacer ?</p>
            <ActionForm action={replaceMealAction} showSuccess={false}>
              <input type="hidden" name="mealId" value={meal.id} />
              <SubmitButton className="btn-ghost btn-sm" pendingLabel="…">
                <Shuffle className="h-4 w-4" aria-hidden="true" /> Au hasard
              </SubmitButton>
            </ActionForm>
          </div>
          {pending ? <p className="text-sm text-muted" role="status">Recherche des meilleures options…</p> : null}
          {error ? <p className="text-sm text-danger" role="alert">{error}</p> : null}
          {options && options.length === 0 ? <p className="text-sm text-muted">Aucune autre recette compatible avec vos préférences.</p> : null}
          {options && options.length > 0 ? (
            <ul className="space-y-1.5">
              {options.map((o) => (
                <li key={o.recipeId}>
                  <ActionForm action={replaceMealAction} showSuccess={false}>
                    <input type="hidden" name="mealId" value={meal.id} />
                    <input type="hidden" name="recipeId" value={o.recipeId} />
                    <SubmitButton className="flex w-full items-center gap-2 rounded-xl bg-white px-3 py-2 text-left text-sm hover:bg-brand-soft" pendingLabel="Remplacement…">
                      <span aria-hidden="true">{o.emoji}</span>
                      <span className="flex-1 font-medium">{o.title}</span>
                      <span className={`tabular-nums font-semibold ${o.deltaCents < 0 ? "text-herb" : o.deltaCents > 0 ? "text-honey" : "text-muted"}`}>
                        {o.deltaCents === 0 ? "même coût" : `${o.deltaCents > 0 ? "+" : "−"}${formatEuros(Math.abs(o.deltaCents))}`}
                      </span>
                    </SubmitButton>
                  </ActionForm>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-2 text-xs text-muted">Écart estimé sur le panier, placard et restes de conditionnement compris.</p>
        </div>
      ) : null}

      {panel === "move" ? (
        <ActionForm action={moveMealAction} className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-sand p-3" onSuccess={() => setPanel("none")} showSuccess={false}>
          <input type="hidden" name="mealId" value={meal.id} />
          <div className="flex-1">
            <label htmlFor={`move-${meal.id}`} className="label">
              Nouveau créneau (échange si déjà occupé)
            </label>
            <select id={`move-${meal.id}`} name="target" className="field" defaultValue={`${meal.date}|${meal.slot}`}>
              {positions.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <SubmitButton className="btn-primary btn-sm">Déplacer</SubmitButton>
        </ActionForm>
      ) : null}
    </article>
  );
}
