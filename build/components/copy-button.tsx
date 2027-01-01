"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";

export function CopyButton({ text, label = "Copier", icon = "copy", className = "btn btn-ghost btn-sm" }: { text: string; label?: string; icon?: "copy" | "share"; className?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text.startsWith("/") && icon === "share" ? location.origin + text : text);
      setState("done");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  };
  const Icon = state === "done" ? Check : icon === "share" ? Share2 : Copy;
  return (
    <button type="button" onClick={copy} className={className}>
      <Icon size={16} aria-hidden />
      <span aria-live="polite">{state === "done" ? (icon === "share" ? "Lien copié" : "Copié") : state === "failed" ? "Copie impossible" : label}</span>
    </button>
  );
}
