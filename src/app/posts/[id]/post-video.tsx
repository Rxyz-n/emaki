"use client";

import { useLayoutEffect, useRef } from "react";

import type { PostMedia } from "@/services/posts";

/** Both repeat. Videos have controls, and ugoira play by themselves, like a GIF. */
export function PostVideo({
  media,
  title,
}: {
  media: PostMedia;
  title: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const isUgoira = media.type === "ugoira";

  useLayoutEffect(() => {
    const video = videoRef.current;
    // Rejects when the browser blocks it, for example to save power.
    if (isUgoira) video?.play().catch(() => {});
    // Next.js keeps this page after people leave it, and the sound would go on.
    return () => video?.pause();
  }, [isUgoira]);

  return (
    <video
      ref={videoRef}
      src={media.url}
      poster={media.posterUrl}
      aria-label={title}
      controls={!isUgoira}
      muted={isUgoira}
      loop
      playsInline
      preload={isUgoira ? "auto" : "metadata"}
      className="size-full object-contain"
    />
  );
}
