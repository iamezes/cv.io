"use client";

import { startTransition, useActionState } from "react";
import { FormMessage } from "@/components/form";
import { settings, type SettingKey } from "@/features/site/settings";
import { saveSettings } from "./actions";
import { FieldInput } from "./fields";

export function SettingsForm({ values }: { values: Record<SettingKey, string> }) {
  const [state, action, pending] = useActionState(saveSettings, undefined);
  const groups = [...new Set(settings.map((s) => s.group))];
  return (
    <form onSubmit={(e) => { e.preventDefault(); const data = new FormData(e.currentTarget); startTransition(() => action(data)); }} className="max-w-3xl space-y-6">
      {groups.map((g) => <fieldset key={g} className="card p-6 sm:p-8"><legend className="float-left mb-6 title-sm">{g}</legend><div className="clear-both space-y-6">{settings.filter((s) => s.group === g).map((s) => <FieldInput key={s.key} field={{ name: s.key, label: s.label, type: s.type, help: "help" in s ? s.help : undefined }} value={values[s.key]} />)}</div></fieldset>)}
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className="btn btn-primary">{pending ? "Enregistrement…" : "Enregistrer"}</button>
    </form>
  );
}
