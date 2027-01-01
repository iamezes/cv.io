"use client";

import { useEffect } from "react";
import { trackResourceView } from "@/features/member/actions";

/** Depuis le navigateur, pour qu'un simple préchargement de lien ne compte pas comme une consultation. */
export function TrackView({ id }: { id: string }) {
  useEffect(() => { void trackResourceView(id); }, [id]);
  return null;
}
