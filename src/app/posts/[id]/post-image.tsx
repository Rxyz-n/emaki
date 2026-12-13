"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { formatBytes } from "@/lib/utils";
import type { PostMedia } from "@/services/posts";

/** Resolves when the image can be shown at once. */
function preloadImage(url: string) {
  const image = document.createElement("img");
  image.src = url;
  return image.decode();
}

/** Shows the sample first, then the original in its place. Large originals wait for a button. */
export function PostImage({
  media,
  title,
  width,
  height,
  fileSize,
}: {
  media: PostMedia;
  title: string;
  width: number;
  height: number;
  fileSize: number;
}) {
  const { url, originalUrl, previewUrl } = media;
  const [isOriginal, setIsOriginal] = useState(url === originalUrl);
  const [isLoaded, setIsLoaded] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  // null on the server.
  const isPhone = useMediaQuery("(width < 40rem)");
  const isLarge = isPhone !== null && fileSize >= (isPhone ? 1e6 : 5e6);
  const loadsItself = isPhone !== null && !isLarge && !isOriginal;

  useEffect(() => {
    if (!loadsItself) return;
    let left = false;
    preloadImage(originalUrl).then(
      () => !left && setIsOriginal(true),
      // The sample stays.
      () => {},
    );
    return () => {
      left = true;
    };
  }, [loadsItself, originalUrl]);

  const loadOriginal = async () => {
    setStatus("loading");
    try {
      await preloadImage(originalUrl);
      setIsOriginal(true);
    } catch {
      setStatus("error");
    }
  };

  return (
    <>
      <a
        href={originalUrl}
        target="_blank"
        rel="noreferrer"
        title="Open the original image"
        className="block size-full rounded-[1.25rem] focus-visible:-outline-offset-2"
      >
        {/* unoptimized: SPEC says not to re-host images */}
        <Image
          src={isOriginal ? originalUrl : url}
          alt={title}
          width={width}
          height={height}
          unoptimized
          preload
          onLoad={() => setIsLoaded(true)}
          // The small preview shows until the image covers it. It would stay visible behind a transparent one.
          style={
            isLoaded ? undefined : { backgroundImage: `url("${previewUrl}")` }
          }
          className="size-full bg-cover bg-center object-contain"
        />
      </a>
      {isLarge && !isOriginal && (
        // At the top: the bottom of the image is often below the window.
        <Button
          type="button"
          tone="secondary"
          size="sm"
          disabled={status === "loading"}
          className="absolute top-3 right-3 bg-background/80 px-3.5 backdrop-blur-sm hover:bg-background disabled:opacity-100"
          onClick={loadOriginal}
        >
          {status === "loading"
            ? "Loading…"
            : status === "error"
              ? "Couldn’t load. Try again"
              : `Load original · ${formatBytes(fileSize)}`}
        </Button>
      )}
    </>
  );
}
