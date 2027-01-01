import { after, NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/env";
import { safeNext } from "@/lib/utils";
import { sendWelcome } from "@/services/email";

/** Liens des emails : token_hash (modèles fournis) ou code PKCE (modèles Supabase par défaut). */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const supabase = await createClient();
  const tokenHash = params.get("token_hash");
  const code = params.get("code");
  const type = (params.get("type") ?? "email") as EmailOtpType;
  const { error } = tokenHash
    ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type }).then(({ data, error }) => {
        // Le lien d'inscription ne sert qu'une fois : l'email de bienvenue aussi.
        const user = data.user;
        if (!error && type === "email" && user?.email) after(() => sendWelcome(user.email!, String(user.user_metadata.full_name ?? "")));
        return { error };
      })
    : code
      ? await supabase.auth.exchangeCodeForSession(code)
      : { error: true };
  return NextResponse.redirect(siteUrl() + (error ? "/connexion?erreur=lien" : safeNext(params.get("next"))));
}
