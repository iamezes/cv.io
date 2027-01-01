import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUser } from "@/services/auth";

/**
 * Sert un fichier privé. Le chemin est lu avec la session du visiteur : si le RLS le masque, 404.
 * La clé privilégiée ne sert qu'ensuite, à signer une URL courte.
 */
export async function GET(_: Request, { params }: { params: Promise<{ type: string; id: string }> }) {
  const { type, id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Introuvable", { status: 404 });
  const supabase = await createClient();
  const user = await getUser();

  let path: string | null | undefined;
  if (type === "ressource")
    path = (await supabase.from("resource_contents").select("file_path").eq("resource_id", id).maybeSingle()).data?.file_path;
  if (type === "document")
    path = (await supabase.from("lesson_documents").select("file_path").eq("id", id).maybeSingle()).data?.file_path;
  if (type === "video")
    path = (await supabase.from("lesson_contents").select("video_path").eq("lesson_id", id).maybeSingle()).data?.video_path;
  if (!path) return new Response("Introuvable", { status: 404 });

  const video = type === "video";
  // Nom d'origine : les fichiers sont stockés sous "<dossier>/<uuid>-<nom>".
  const filename = path.split("/").pop()!.replace(/^[0-9a-f-]{36}-/, "");
  const { data, error } = await createAdminClient()
    .storage.from("private")
    .createSignedUrl(path, video ? 4 * 3600 : 60, video ? undefined : { download: filename });
  if (error) {
    console.error("Signature de fichier", path, error.message);
    return new Response("Fichier indisponible", { status: 404 });
  }
  if (user && !video) {
    const { error: logError } = await supabase
      .from("downloads")
      .insert({ user_id: user.id, ...(type === "ressource" ? { resource_id: id } : { document_id: id }) });
    if (logError) console.error("Journal de téléchargement", logError.message);
  }
  return NextResponse.redirect(data.signedUrl, { headers: { "Cache-Control": "private, no-store" } });
}
