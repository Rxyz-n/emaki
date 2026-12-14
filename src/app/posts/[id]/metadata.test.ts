import { describe, expect, it } from "vitest";

import type { PostDetails } from "@/services/posts";

import { postMetadata } from "./metadata";

const post = {
  id: 7,
  copyright: "vocaloid",
  artist: "someone",
  width: 848,
  height: 1200,
  fileType: "PNG",
  date: "13 Dec 2026",
  rating: "General",
  media: { type: "image", url: "sample.jpg", posterUrl: "720.webp" },
  tags: { character: ["hatsune_miku", "kagamine_rin"] },
} as PostDetails;

describe("postMetadata", () => {
  it("describes the post", () => {
    expect(postMetadata(post)).toMatchObject({
      title: "vocaloid artwork by someone | Emaki",
      description:
        "848 × 1200 PNG with hatsune miku, kagamine rin. Posted on 13 Dec 2026.",
    });
  });

  it("leaves out the characters when there are none", () => {
    const tags = { ...post.tags, character: [] };
    expect(postMetadata({ ...post, tags }).description).toBe(
      "848 × 1200 PNG. Posted on 13 Dec 2026.",
    );
  });

  it.each(["General", "Sensitive"] as const)(
    "previews the image itself when it is %s",
    (rating) => {
      const metadata = postMetadata({ ...post, rating });
      expect(metadata.openGraph?.images).toEqual(["sample.jpg"]);
      expect(metadata.other).toBeUndefined();
    },
  );

  it.each(["Questionable", "Explicit"] as const)(
    "previews only a blurred image and marks the page as adult when it is %s",
    (rating) => {
      const metadata = postMetadata({ ...post, rating });
      expect(metadata.openGraph?.images).toEqual([
        { url: "/api/posts/7/blur", width: 1200, height: 630 },
      ]);
      expect(JSON.stringify(metadata)).not.toMatch(/sample\.jpg|720\.webp/);
      expect(metadata.other).toEqual({ rating: "adult" });
    },
  );

  it("previews a still image of a video", () => {
    const media = { ...post.media!, type: "video" as const, url: "video.mp4" };
    expect(postMetadata({ ...post, media }).openGraph?.images).toEqual([
      "720.webp",
    ]);
  });

  it.each(["General", "Explicit"] as const)(
    "has no image when a post that is %s is banned",
    (rating) => {
      const metadata = postMetadata({ ...post, rating, media: null });
      expect(metadata.openGraph?.images).toBeUndefined();
    },
  );
});
