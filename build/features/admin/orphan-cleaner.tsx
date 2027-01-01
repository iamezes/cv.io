"use client";

import { useState, useTransition } from "react";
import { FormMessage } from "@/components/form";
import { ConfirmModal } from "@/components/modal";
import type { FormState } from "@/lib/form";
import { plural } from "@/lib/utils";
import { deleteOrphanFiles } from "./actions";

export function OrphanCleaner({ paths }: { paths: string[] }) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<FormState>();
  const label = plural(paths.length, "fichier");
  return (
    <div className="space-y-4">
      <ConfirmModal trigger={pending ? "Suppression…" : `Supprimer ${label}`} triggerClass="btn btn-danger" title={`Supprimer ${label} ?`} confirmLabel="Supprimer définitivement" onConfirm={() => start(async () => setState(await deleteOrphanFiles(paths)))}>
        Cette suppression est définitive. Un fichier redevenu utilisé entre-temps est conservé.
      </ConfirmModal>
      <FormMessage state={state} />
    </div>
  );
}
