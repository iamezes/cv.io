"use client";

import { useFormStatus } from "react-dom";
import { useId, useState, type ComponentProps, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cx } from "@/lib/utils";
import { Notice } from "@/components/ui";
import type { FormState } from "@/lib/form";

export function SubmitButton({ children, pending: label = "Un instant…", className = "btn-primary", ...props }: ComponentProps<"button"> & { pending?: string }) {
  const { pending } = useFormStatus();
  return (
    <button {...props} type="submit" disabled={pending || props.disabled} className={cx("btn", className)}>
      {pending ? label : children}
    </button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (state?.error) return <Notice tone="error">{state.error}</Notice>;
  if (state?.success) return <Notice tone="success">{state.success}</Notice>;
  return null;
}

export function Input({ label, help, type, ...props }: ComponentProps<"input"> & { label: string; help?: ReactNode }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const secret = type === "password";
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-[15px] font-medium">{label}</label>
      <div className="relative">
        <input id={id} {...props} type={secret && visible ? "text" : type} aria-describedby={help ? `${id}-help` : undefined} className={cx("field", secret && "pr-12")} />
        {secret && (
          <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"} className="icon-btn absolute top-1 right-1">
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {help && <p id={`${id}-help`} className="mt-2 text-sm text-ink-3">{help}</p>}
    </div>
  );
}
