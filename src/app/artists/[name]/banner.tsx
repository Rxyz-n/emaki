"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import { useMediaQuery } from "@/hooks/use-media-query";
import { preloadImage } from "@/lib/utils";
import type { Banner as BannerImage } from "@/services/posts";

/** From edge to edge, behind the start of the page. Wide windows then get the original in place of the first image. */
export function Banner({ url, originalUrl, width, height }: BannerImage) {
  const [src, setSrc] = useState(url);
  // The first image is wide enough for phones.
  const isWide = useMediaQuery("(width >= 40rem)");

  useEffect(() => {
    if (!isWide || !originalUrl) return;
    let left = false;
    preloadImage(originalUrl).then(
      () => !left && setSrc(originalUrl),
      // The first image stays.
      () => {},
    );
    return () => {
      left = true;
    };
  }, [isWide, originalUrl]);

  return (
    // unoptimized: SPEC says not to re-host images
    <Image
      src={src}
      alt=""
      width={width}
      height={height}
      unoptimized
      preload
      // Only 14% of the image is left behind the small text, which stays readable on any image.
      className="absolute inset-x-0 top-0 h-56 w-full bg-card mask-[linear-gradient(white_35%,rgb(255_255_255/0.14)_84%,transparent)] object-cover object-[50%_20%] sm:h-88"
    />
  );
}
