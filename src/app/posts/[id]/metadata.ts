import type { Metadata } from "next";

import { openGraph, postTitle } from "@/lib/utils";
import type { PostDetails } from "@/services/posts";

/** What search engines and link previews show. NSFW images are blurred there, because the page hides them too. */
export function postMetadata(post: PostDetails): Metadata {
  const { media, tags } = post;
  const isNsfw = post.rating === "Questionable" || post.rating === "Explicit";
  const image = isNsfw
    ? { url: `/api/posts/${post.id}/blur`, width: 1200, height: 630 }
    : media?.type === "image"
      ? media.url
      : media?.posterUrl;
  const characters = tags.character
    .slice(0, 3)
    .map((name) => name.replaceAll("_", " "))
    .join(", ");

  return {
    title: `${postTitle(post)} | Emaki`,
    description: `${post.width} × ${post.height} ${post.fileType}${characters && ` with ${characters}`}. Posted on ${post.date}.`,
    openGraph: { ...openGraph, images: media && image ? [image] : undefined },
    twitter: { card: "summary_large_image" },
    // For Google's SafeSearch.
    other: isNsfw ? { rating: "adult" } : undefined,
  };
}
