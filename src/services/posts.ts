import "server-only";

import { cacheLife } from "next/cache";

import type { PostFilter, Rating } from "@/lib/post-filter";

import { api } from "./api";

export type FeedTab = "hot" | "new";

export type Post = {
  id: number;
  imageUrl: string;
  previewUrl: string;
  width: number;
  height: number;
  copyright: string;
  artist: string;
  isVideo: boolean;
  /** In seconds. Only for posts that move. */
  duration: number | null;
};

export type FeedPage = { posts: Post[]; nextPage: string | null };

type ApiPost = {
  id: number;
  image_width: number;
  image_height: number;
  file_ext: string;
  file_url?: string;
  tag_string_artist: string;
  tag_string_copyright: string;
  media_asset: {
    duration: number | null;
    variants?: { type: string; url: string }[];
  };
};

const feedTags = { hot: "order:rank", new: "" };

// "Sensitive" posts (rating:s) are only in All: too much for Safe, too little for NSFW.
const ratingTags = { all: "", safe: "rating:g", nsfw: "rating:q,e" };

// GIFs and other animations count as images. Video is what needs a player.
const typeTags = {
  all: "",
  image: "-filetype:mp4,webm",
  video: "filetype:mp4,webm",
};

// Danbooru drops the rank order when given a `b<id>` cursor, so Hot uses page numbers.
const pageFormats = { hot: /^[1-9]\d{0,2}$/, new: /^b\d{1,10}$/ };

export function isFeedPageParam(tab: FeedTab, page: string) {
  return pageFormats[tab].test(page);
}

function toPost(post: ApiPost): Post[] {
  const { variants } = post.media_asset;
  const image = variants?.find((variant) => variant.type === "720x720");
  const preview = variants?.find((variant) => variant.type === "180x180");
  // Hidden posts have no file_url.
  if (!post.file_url || !image || !preview) return [];
  return [
    {
      id: post.id,
      imageUrl: image.url,
      previewUrl: preview.url,
      width: post.image_width,
      height: post.image_height,
      copyright: post.tag_string_copyright.split(" ")[0].replaceAll("_", " "),
      artist: post.tag_string_artist.replaceAll(" ", ", ") || "Unknown artist",
      isVideo: post.file_ext === "mp4" || post.file_ext === "webm",
      duration: post.media_asset.duration,
    },
  ];
}

/** `page`: the previous page's `nextPage`, or null for the first page. */
export async function getFeedPage(
  tab: FeedTab,
  page: string | null,
  { rating, type }: PostFilter,
): Promise<FeedPage> {
  "use cache";
  cacheLife("minutes");

  const tags = [feedTags[tab], ratingTags[rating], typeTags[type]]
    .filter(Boolean)
    .join(" ");
  const params = new URLSearchParams({ tags, limit: "40" });
  if (page) params.set("page", page);
  const posts = await api<ApiPost[]>("/posts.json", params);

  const last = posts.at(-1);
  const nextPage = tab === "hot" ? `${Number(page ?? 1) + 1}` : `b${last?.id}`;
  return { posts: posts.flatMap(toPost), nextPage: last ? nextPage : null };
}

/** The 10 best posts of the last full day. The current day starts out empty. */
export async function getDailyRanking(rating: Rating): Promise<Post[]> {
  "use cache";
  cacheLife("hours");

  // Danbooru's days follow New York time. en-CA formats dates as YYYY-MM-DD.
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const date = yesterday.toLocaleDateString("en-CA", {
    timeZone: "America/New_York",
  });
  const params = new URLSearchParams({
    tags: ["order:score", ratingTags[rating], `date:${date}`]
      .filter(Boolean)
      .join(" "),
    limit: "10",
  });
  const posts = await api<ApiPost[]>("/posts.json", params);
  return posts.flatMap(toPost);
}
