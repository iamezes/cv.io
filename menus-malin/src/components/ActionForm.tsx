"use client";

import { type ReactNode, useActionState, useEffect, useRef } from "react";
import type { ActionState } from "@/lib/server/action";

type Action = (state: ActionState, formData: FormData) => Promise<ActionState>;

/**
 * Formulaire branché sur une action serveur : affiche les erreurs et confirmations
 * dans une zone annoncée aux lecteurs d'écran.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  onSuccess,
  showSuccess = true,
  id,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  onSuccess?: (state: NonNullable<ActionState>) => void;
  showSuccess?: boolean;
  id?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  useEffect(() => {
    if (state?.ok) {
      if (resetOnSuccess) ref.current?.reset();
      onSuccessRef.current?.(state);
    }
  }, [state, resetOnSuccess]);

  return (
    <form ref={ref} action={formAction} className={className} id={id} noValidate={false}>
      {children}
      <FormMessage state={state} showSuccess={showSuccess} />
    </form>
  );
}

export function FormMessage({ state, showSuccess = true }: { state: ActionState; showSuccess?: boolean }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {state?.error ? (
        <p className="mt-3 rounded-xl bg-danger-soft px-3 py-2 text-sm font-medium text-danger" role="alert">
          {state.error}
        </p>
      ) : null}
      {showSuccess && state?.ok && state.message ? (
        <p className="mt-3 rounded-xl bg-herb-soft px-3 py-2 text-sm font-medium text-herb">{state.message}</p>
      ) : null}
    </div>
  );
}
