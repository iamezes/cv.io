"use client";

import { useOptimistic, useTransition } from "react";
import { Star } from "lucide-react";
import { toggleFavorite } from "@/features/member/actions";

export function FavoriteButton({ id, name, favorite }: { id: string; name: string; favorite: boolean }) {
  const [, start] = useTransition();
  const [on, setOn] = useOptimistic(favorite);
  return (
    <button type="button" aria-pressed={on} aria-label={`Favori : ${name}`} onClick={() => start(async () => { setOn(!on); await toggleFavorite(id, !on); })} className="icon-btn">
      <Star size={20} className={on ? "text-accent" : undefined} fill={on ? "currentColor" : "none"} />
    </button>
  );
}
