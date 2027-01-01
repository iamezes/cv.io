"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormMessage, Input, SubmitButton } from "@/components/form";
import { deleteAccount, requestReset, signIn, signUp, updatePassword, updateProfile } from "./actions";

const query = (next?: string) => (next ? `?next=${encodeURIComponent(next)}` : "");
const link = "text-accent-soft underline underline-offset-4";

export function SignInForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signIn, undefined);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <Input label="Email" name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} />
      <Input label="Mot de passe" name="password" type="password" autoComplete="current-password" required />
      <p className="text-right text-[15px]"><Link href="/mot-de-passe-oublie" className={link}>Mot de passe oublié ?</Link></p>
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full">Se connecter</SubmitButton>
      <p className="text-center text-[15px] text-ink-2">Pas encore de compte ? <Link href={`/inscription${query(next)}`} className={link}>Créer un compte</Link></p>
    </form>
  );
}

export function SignUpForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signUp, undefined);
  if (state?.success) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <Input label="Nom" name="full_name" autoComplete="name" required maxLength={120} defaultValue={state?.fields?.full_name} />
      <Input label="Email" name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} />
      <Input label="Mot de passe" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} help="8 caractères minimum." />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full">Créer mon compte</SubmitButton>
      <p className="text-center text-sm text-ink-3">Tes données sont décrites dans la <Link href="/confidentialite" className={link}>politique de confidentialité</Link>.</p>
      <p className="text-center text-[15px] text-ink-2">Déjà inscrit ? <Link href={`/connexion${query(next)}`} className={link}>Se connecter</Link></p>
    </form>
  );
}

export function ResetRequestForm() {
  const [state, action] = useActionState(requestReset, undefined);
  return (
    <form action={action} className="space-y-5">
      <Input label="Email" name="email" type="email" autoComplete="email" required defaultValue={state?.fields?.email} />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full">Recevoir le lien</SubmitButton>
      <p className="text-center text-[15px]"><Link href="/connexion" className={link}>Retour à la connexion</Link></p>
    </form>
  );
}

export function PasswordForm({ continueTo }: { continueTo?: string }) {
  const [state, action] = useActionState(updatePassword, undefined);
  return (
    <form action={action} className="space-y-5">
      <Input label="Nouveau mot de passe" name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} help="8 caractères minimum." />
      <Input label="Confirme le mot de passe" name="confirm" type="password" autoComplete="new-password" required />
      <FormMessage state={state} />
      {state?.success && continueTo ? <Link href={continueTo} className="btn btn-primary w-full">Ouvrir mon espace</Link> : <SubmitButton>Enregistrer le mot de passe</SubmitButton>}
    </form>
  );
}

export function ProfileForm({ name }: { name: string }) {
  const [state, action] = useActionState(updateProfile, undefined);
  return (
    <form action={action} className="space-y-5">
      <Input label="Nom" name="full_name" autoComplete="name" required maxLength={120} defaultValue={state?.fields?.full_name ?? name} />
      <FormMessage state={state} />
      <SubmitButton>Enregistrer</SubmitButton>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action] = useActionState(deleteAccount, undefined);
  return (
    <form action={action} className="space-y-5">
      <Input label="Ton mot de passe actuel" name="password" type="password" autoComplete="current-password" required />
      <label className="flex gap-3 text-[15px] leading-relaxed text-ink-2">
        <input type="checkbox" name="confirm" required className="check mt-0.5" />
        <span>Je comprends que mes accès, achats compris, sont perdus définitivement et sans remboursement automatique.</span>
      </label>
      <FormMessage state={state} />
      <SubmitButton className="btn-danger" pending="Suppression…">Supprimer définitivement mon compte</SubmitButton>
    </form>
  );
}
