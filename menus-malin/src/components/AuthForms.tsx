"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction } from "@/app/(auth)/actions";
import { FormMessage } from "./ActionForm";
import { SubmitButton } from "./SubmitButton";

function PasswordField({ name = "password", label = "Mot de passe", autoComplete, hint }: { name?: string; label?: string; autoComplete: string; hint?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={name} className="label">
        {label}
      </label>
      <div className="relative">
        <input id={name} name={name} type={visible ? "text" : "password"} autoComplete={autoComplete} required className="field pr-24" aria-describedby={hint ? `${name}-hint` : undefined} />
        <button type="button" className="btn-ghost btn-sm absolute right-1 top-1/2 -translate-y-1/2" onClick={() => setVisible((v) => !v)} aria-pressed={visible}>
          {visible ? "Masquer" : "Afficher"}
        </button>
      </div>
      {hint ? (
        <p id={`${name}-hint`} className="hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function LoginForm({ suite }: { suite?: string }) {
  const [state, action] = useActionState(loginAction, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="suite" value={suite ?? ""} />
      <div>
        <label htmlFor="email" className="label">
          Adresse e-mail
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field" />
      </div>
      <PasswordField autoComplete="current-password" />
      <div className="text-right text-sm">
        <Link href="/mot-de-passe-oublie" className="font-semibold text-brand underline">
          Mot de passe oublié ?
        </Link>
      </div>
      <SubmitButton className="btn-primary w-full" pendingLabel="Connexion…">
        Se connecter
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function RegisterForm({ suite, email }: { suite?: string; email?: string }) {
  const [state, action] = useActionState(registerAction, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="suite" value={suite ?? ""} />
      <div>
        <label htmlFor="name" className="label">
          Prénom
        </label>
        <input id="name" name="name" autoComplete="given-name" required className="field" />
      </div>
      <div>
        <label htmlFor="email" className="label">
          Adresse e-mail
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field" defaultValue={email} />
      </div>
      <PasswordField autoComplete="new-password" hint="Au moins 10 caractères. Une phrase facile à retenir fonctionne très bien." />
      <label className="flex items-start gap-2 text-sm text-ink-soft">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 accent-brand" />
        <span>
          J'accepte les conditions d'utilisation et la politique de confidentialité. Mes données servent uniquement à planifier les repas de mon foyer.
        </span>
      </label>
      <SubmitButton className="btn-primary w-full" pendingLabel="Création du compte…">
        Créer mon compte gratuit
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState(forgotPasswordAction, null);
  const devLink = state?.data?.devLink as string | undefined;
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="email" className="label">
          Adresse e-mail du compte
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field" />
      </div>
      <SubmitButton className="btn-primary w-full" pendingLabel="Envoi…">
        Recevoir un lien
      </SubmitButton>
      <FormMessage state={state} />
      {devLink ? (
        <p className="rounded-xl border border-dashed border-honey bg-honey-soft p-3 text-sm">
          Mode développement (aucun serveur d'e-mail configuré) :{" "}
          <a href={devLink} className="font-semibold text-brand underline">
            ouvrir le lien de réinitialisation
          </a>
        </p>
      ) : null}
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordAction, null);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <PasswordField autoComplete="new-password" label="Nouveau mot de passe" hint="Au moins 10 caractères." />
      <PasswordField name="confirm" autoComplete="new-password" label="Confirmez le mot de passe" />
      <SubmitButton className="btn-primary w-full" pendingLabel="Enregistrement…">
        Enregistrer et me connecter
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
