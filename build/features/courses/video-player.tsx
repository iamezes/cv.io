"use client";

import { useEffect, useRef, useState } from "react";
import { saveProgress } from "@/features/member/actions";

/** Vidéo hébergée : reprend où l'élève s'est arrêté et enregistre la position toutes les 10 secondes. */
export function VideoPlayer({ lessonId, title, resumeAt, track }: { lessonId: string; title: string; resumeAt: number; track: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const saved = useRef(resumeAt);
  const [failed, setFailed] = useState(false);

  // Dans un effet et non par onLoadedMetadata : Firefox et Safari chargent souvent la vidéo avant
  // que React n'ait pris la page en main, et l'événement serait alors manqué.
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const resume = () => { if (resumeAt > 5 && resumeAt < video.duration - 10) video.currentTime = resumeAt; };
    const fail = () => setFailed(true);
    if (video.error) fail();
    else if (video.readyState >= HTMLMediaElement.HAVE_METADATA) resume();
    else video.addEventListener("loadedmetadata", resume, { once: true });
    video.addEventListener("error", fail);
    return () => {
      video.removeEventListener("loadedmetadata", resume);
      video.removeEventListener("error", fail);
    };
    // La position de départ ne compte qu'à l'ouverture du chapitre.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId]);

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
      className="aspect-video w-full rounded-[20px] bg-black"
    />
  );
}
