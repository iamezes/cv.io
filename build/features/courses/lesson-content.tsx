import { FileDown } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { embedUrl } from "@/lib/utils";
import type { getLessonContent } from "@/services/content";
import { VideoPlayer } from "./video-player";

type Content = NonNullable<Awaited<ReturnType<typeof getLessonContent>>>;

export function LessonContent({ lessonId, title, content, resumeAt, track }: { lessonId: string; title: string; content: Content; resumeAt?: number; track?: boolean }) {
  const embed = !content.video_path && content.video_url ? embedUrl(content.video_url) : null;
  return (
    <div className="space-y-10">
      {content.video_path && <VideoPlayer lessonId={lessonId} title={title} resumeAt={resumeAt ?? 0} track={!!track} />}
      {embed && <iframe src={embed} title={title} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" className="aspect-video w-full rounded-[20px] bg-surface" />}
      {content.video_url && !embed && !content.video_path && <a href={content.video_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Ouvrir la vidéo</a>}
      {content.body && <Markdown>{content.body}</Markdown>}
      {content.documents.length > 0 && (
        <section>
          <h2 className="title-sm mb-3">Documents</h2>
          <ul className="space-y-2">
            {content.documents.map((d) => (
              <li key={d.id}><a href={`/api/fichiers/document/${d.id}`} className="card card-link flex items-center gap-3 rounded-2xl! px-5 py-4"><FileDown size={18} className="text-accent" aria-hidden />{d.title}</a></li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
