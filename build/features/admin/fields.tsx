"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { createClient } from "@/lib/supabase/browser";
import { slugify } from "@/lib/utils";
import type { Field } from "./entities";

type Options = { id: string; name: string }[];

function display(field: Field, value: unknown): string {
  if (value === null || value === undefined) return typeof field.initial === "string" ? field.initial : "";
  if (field.type === "price") return String(Number(value) / 100).replace(".", ",");
  if (field.type === "list") return (value as string[]).join("\n");
  return String(value);
}

/** Les champs sont contrôlés pour ne rien perdre quand le serveur refuse l'enregistrement. */
export function FieldInput({ field, value, options }: { field: Field; value: unknown; options?: Options }) {
  const id = useId();
  const [text, setText] = useState(() => display(field, value));
  const [on, setOn] = useState(() => Boolean(value ?? field.initial));
  // Reprend ce qui a été saisi avant que React ne prenne la page en main (visible dans Safari).
  useEffect(() => {
    const el = document.getElementById(id);
    /* eslint-disable react-hooks/set-state-in-effect -- lecture unique du DOM à l'ouverture, pas un état dérivé */
    if (el instanceof HTMLInputElement && el.type === "checkbox") setOn(el.checked);
    else if (el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el instanceof HTMLInputElement && el.type !== "file")) setText(el.value);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [id]);
  const help = field.help && <p id={`${id}-help`} className="mt-2 text-sm text-ink-3">{field.help}</p>;
  const common = { id, name: field.name, required: field.required, value: text, "aria-describedby": field.help ? `${id}-help` : undefined };

  if (field.type === "boolean")
    return <div className="flex gap-3"><input type="checkbox" id={id} name={field.name} checked={on} onChange={(e) => setOn(e.target.checked)} className="check" aria-describedby={common["aria-describedby"]} /><div><label htmlFor={id} className="font-medium">{field.label}</label>{help && <div className="-mt-1">{help}</div>}</div></div>;

  const label = <label htmlFor={id} className="mb-2 block text-[15px] font-medium">{field.label}{!field.required && <span className="font-normal text-ink-3"> (facultatif)</span>}</label>;

  if (field.type === "markdown") return <MarkdownInput label={label} help={help} text={text} setText={setText} common={common} />;
  if (field.type === "image" || field.type === "file") return <div>{label}<FileInput field={field} id={id} text={text} setText={setText} />{help}</div>;
  if (field.type === "textarea" || field.type === "list") return <div>{label}<textarea {...common} rows={field.type === "list" ? 5 : 3} onChange={(e) => setText(e.target.value)} className="field" />{help}</div>;
  if (field.type === "select")
    return <div>{label}<select {...common} onChange={(e) => setText(e.target.value)} className="field">{!field.options && <option value="">Choisir…</option>}{field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}{options?.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>{help}</div>;
  return <div>{label}<input {...common} type={field.type === "url" ? "url" : "text"} inputMode={field.type === "number" ? "numeric" : field.type === "price" ? "decimal" : undefined} onChange={(e) => setText(e.target.value)} className="field" />{help}</div>;
}

const tools: [name: string, before: string, after: string, sample: string][] = [
  ["Titre", "\n## ", "\n", "Titre"],
  ["Gras", "**", "**", "texte"],
  ["Liste", "\n- ", "\n", "élément"],
  ["Lien", "[", "](https://)", "texte"],
  ["Bloc de code", "\n```\n", "\n```\n", "contenu"],
];

type Common = React.ComponentProps<"textarea">;
function MarkdownInput({ label, help, text, setText, common }: { label: React.ReactNode; help: React.ReactNode; text: string; setText: (t: string) => void; common: Common }) {
  const [preview, setPreview] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);
  const wrap = (before: string, after: string, sample: string) => {
    const el = ref.current!;
    const { selectionStart: a, selectionEnd: b } = el;
    const selected = text.slice(a, b) || sample;
    setText(text.slice(0, a) + before + selected + after + text.slice(b));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + before.length + selected.length); });
  };
  return (
    <div>
      {label}
      <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Mise en forme">
        {!preview && tools.map(([name, ...args]) => <button key={name} type="button" onClick={() => wrap(...args)} className="btn btn-ghost btn-sm">{name}</button>)}
        <button type="button" aria-pressed={preview} onClick={() => setPreview(!preview)} className="btn btn-ghost btn-sm ml-auto">{preview ? "Modifier" : "Aperçu"}</button>
      </div>
      {preview && <div className="field min-h-48 p-5">{text ? <Markdown>{text}</Markdown> : <p className="text-ink-3">Rien à afficher.</p>}</div>}
      <textarea ref={ref} {...common} rows={12} hidden={preview} onChange={(e) => setText(e.target.value)} className="field font-mono text-[14px]! leading-relaxed" />
      {help}
    </div>
  );
}

function FileInput({ field, id, text, setText }: { field: Field; id: string; text: string; setText: (t: string) => void }) {
  const [state, setState] = useState<{ busy?: boolean; error?: string }>({});
  const image = field.type === "image";
  async function upload(file?: File) {
    if (!file) return;
    if (image && file.size > 5 * 1024 * 1024) return setState({ error: "L'image dépasse 5 Mo." });
    setState({ busy: true });
    const dot = file.name.lastIndexOf(".");
    const name = `${slugify(dot > 0 ? file.name.slice(0, dot) : file.name) || "fichier"}${dot > 0 ? file.name.slice(dot).toLowerCase().replace(/[^a-z0-9.]/g, "") : ""}`;
    const path = `${new Date().getFullYear()}/${crypto.randomUUID()}-${name}`;
    const bucket = createClient().storage.from(image ? "media" : "private");
    // Envoi direct vers Supabase Storage : pas de limite de taille de l'hébergeur. Le RLS exige un administrateur.
    const { error } = await bucket.upload(path, file, { contentType: file.type || "application/octet-stream" });
    if (error) return setState({ error: /size|large/i.test(error.message) ? "Ce fichier dépasse la taille autorisée par Supabase Storage." : "L'envoi a échoué. Vérifie le format et réessaie." });
    setText(image ? bucket.getPublicUrl(path).data.publicUrl : path);
    setState({});
  }
  return (
    <div>
      <input type="hidden" name={field.name} value={text} />
      {text && (
        <div className="mb-3 flex items-center gap-3 rounded-2xl bg-bg p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image && <img src={text} alt="" className="h-14 w-20 rounded-lg object-cover" />}
          <span className="min-w-0 flex-1 truncate text-sm text-ink-2">{text.split("/").pop()?.replace(/^[0-9a-f-]{36}-/, "")}</span>
          <button type="button" aria-label="Retirer le fichier" onClick={() => setText("")} className="icon-btn"><X size={18} /></button>
        </div>
      )}
      <label htmlFor={id} className="btn btn-ghost focus-within:outline-2 focus-within:outline-accent">
        <Upload size={17} aria-hidden />{state.busy ? "Envoi en cours…" : text ? "Remplacer" : "Choisir un fichier"}
        <input id={id} type="file" disabled={state.busy} accept={field.accept ?? (image ? "image/png,image/jpeg,image/webp,image/avif" : undefined)} onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} className="sr-only" />
      </label>
      {state.error && <p role="alert" className="mt-2 text-sm text-danger">{state.error}</p>}
    </div>
  );
}
