"use client";

import { useEffect, useRef, useState } from "react";
import { saveProgress } from "@/features/member/actions";

/** Vidéo hébergée : reprend où l'élève s'est arrêté et enregistre la position toutes les 10 secondes. */
export function VideoPlayer({ lessonId, title, resumeAt, track }: { lessonId: string; title: string; resumeAt: number; track: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const saved = useRef(resumeAt);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || !track) return;
    const save = () => {
      if (Math.abs(video.currentTime - saved.current) < 1) return;
      saved.current = video.currentTime;
      void saveProgress(lessonId, { seconds: video.currentTime });
    };
    const tick = () => Math.abs(video.currentTime - saved.current) >= 10 && save();
    const hide = () => document.visibilityState === "hidden" && save();
    video.addEventListener("timeupdate", tick);
    video.addEventListener("pause", save);
    document.addEventListener("visibilitychange", hide);
    return () => {
      video.removeEventListener("timeupdate", tick);
      video.removeEventListener("pause", save);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [lessonId, track]);

  if (failed) return <p role="alert" className="stage grid aspect-video place-items-center p-6 text-center">La vidéo n&apos;a pas pu se charger. Recharge la page.</p>;
  return (
    <video
      ref={ref} src={`/api/fichiers/video/${lessonId}`} controls playsInline preload="metadata" controlsList="nodownload" aria-label={title}
      onLoadedMetadata={(e) => { if (resumeAt > 5 && resumeAt < e.currentTarget.duration - 10) e.currentTarget.currentTime = resumeAt; }}
      onError={() => setFailed(true)} className="aspect-video w-full rounded-[20px] bg-black"
    />
  );
}
