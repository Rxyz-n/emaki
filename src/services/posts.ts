import "server-only";

import { cacheLife } from "next/cache";

import type { FeedPaging, PostFilter, Rating } from "@/lib/advanced-config";

import { api, lastFullDay } from "./api";

export const feedTabs = [
  "hot",
  "new",
  "top-day",
  "top-week",
  "top-month",
  "top-all",
] as const;
export type FeedTab = (typeof feedTabs)[number];

/** `tag`: only posts with this tag. Check it with `isTag` first. */
export type PostQuery = PostFilter & { tag?: string };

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
  /** Has a parent or child post, such as another page or version of the same work. */
  hasRelated: boolean;
  /** Over 3 times as tall as wide, such as a webtoon. Cards show only the top. */
  isTall: boolean;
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
  parent_id: number | null;
  has_visible_children: boolean;
  media_asset: {
    duration: number | null;
    variants?: { type: string; url: string }[];
  };
};

/** `days` full days, ending yesterday. Danbooru includes both ends of a range. */
function topTags(days: number) {
  const lastDay = lastFullDay();
  if (days === 1) return `order:score date:${lastDay}`;
  const firstDay = new Date(lastDay);
  firstDay.setUTCDate(firstDay.getUTCDate() - days + 1);
  return `order:score date:${firstDay.toISOString().slice(0, 10)}..${lastDay}`;
}

const feedTags: Record<FeedTab, () => string> = {
  hot: () => "order:rank",
  new: () => "",
  "top-day": () => topTags(1),
  "top-week": () => topTags(7),
  "top-month": () => topTags(30),
  "top-all": () => "order:score",
};

// "Sensitive" posts (rating:s) are only in All: too much for Safe, too little for NSFW.
const ratingTags = { all: "", safe: "rating:g", nsfw: "rating:q,e" };

// GIFs and other animations count as images. Video is what needs a player.
const typeTags = {
  all: "",
  image: "-filetype:mp4,webm",
  video: "filetype:mp4,webm",
};

const pageSize = 40;
// Danbooru answers with an error after this page.
const maxPage = 1000;

// Danbooru drops `order:` when given a `b<id>` cursor, so only New can use one.
// Infinite scroll needs it there: new posts would shift numbered pages.
const pageNumber = /^(?:[1-9]\d{0,2}|1000)$/;
const idCursor = /^b\d{1,10}$/;

export function isFeedPageParam(tab: FeedTab, page: string) {
  return pageNumber.test(page) || (tab === "new" && idCursor.test(page));
}

/** The page in the URL, or 1 if it is not valid. Infinite scroll has no pages, so it ignores the URL. */
export function parsePage(
  paging: FeedPaging,
  value: unknown,
): number | undefined {
  if (paging === "infinite") return undefined;
  return typeof value === "string" && pageNumber.test(value)
    ? Number(value)
    : 1;
}

/** False for anything but a single search term: a tag like `rating:e or` would undo the rating filter. */
export function isTag(tag: string) {
  return /^\S+$/.test(tag);
}

function toPost(post: ApiPost): Post[] {
  const { variants } = post.media_asset;
  const image = variants?.find((variant) => variant.type === "720x720");
  const preview = variants?.find((variant) => variant.type === "180x180");
  // Hidden posts have no file_url.
  if (!post.file_url || !image || !preview) return [];
  const ratio = post.image_height / post.image_width;
  // 720x720 limits the height, so a tall image can be narrower there than a card, and look blurry.
  // Posts that move keep it: their larger files are not images.
  const wideImage =
    ratio > 2.5 && post.media_asset.duration === null
      ? (variants?.find((variant) => variant.type === "sample") ??
        variants?.find((variant) => variant.type === "original"))
      : undefined;
  return [
    {
      id: post.id,
      imageUrl: (wideImage ?? image).url,
      previewUrl: preview.url,
      width: post.image_width,
      height: post.image_height,
      copyright: post.tag_string_copyright.split(" ")[0].replaceAll("_", " "),
      artist: post.tag_string_artist.replaceAll(" ", ", ") || "Unknown artist",
      isVideo: post.file_ext === "mp4" || post.file_ext === "webm",
      duration: post.media_asset.duration,
      // Not has_children: it stays true when every child is deleted.
      hasRelated: post.parent_id !== null || post.has_visible_children,
      isTall: ratio > 3,
    },
  ];
}

function searchTags(tab: FeedTab, { rating, type, tag }: PostQuery) {
  return [tag, feedTags[tab](), ratingTags[rating], typeTags[type]]
    .filter(Boolean)
    .join(" ");
}

/** `page`: a page number, the previous page's `nextPage`, or null for the first page. */
export async function getFeedPage(
  tab: FeedTab,
  page: string | null,
  query: PostQuery,
): Promise<FeedPage> {
  "use cache";
  cacheLife("minutes");

  const params = new URLSearchParams({
    tags: searchTags(tab, query),
    limit: `${pageSize}`,
  });
  if (page) params.set("page", page);
  const posts = await api<ApiPost[]>("/posts.json", params);

  const last = posts.at(-1);
  const nextPage = tab === "new" ? `b${last?.id}` : `${Number(page ?? 1) + 1}`;
  return { posts: posts.flatMap(toPost), nextPage: last ? nextPage : null };
}

/** The number of the last page, at least 1. */
export async function getLastPage(
  tab: FeedTab,
  query: PostQuery,
): Promise<number> {
  "use cache";
  cacheLife("hours");

  const { counts } = await api<{ counts: { posts: number | null } }>(
    "/counts/posts.json",
    new URLSearchParams({ tags: searchTags(tab, query) }),
  );
  // Danbooru gives up counting searches with very many posts, such as `1girl`.
  if (counts.posts === null) return maxPage;
  return Math.min(Math.max(Math.ceil(counts.posts / pageSize), 1), maxPage);
}

/** The 10 best posts of the last full day. */
export async function getDailyRanking(rating: Rating): Promise<Post[]> {
  "use cache";
  cacheLife("hours");

  const params = new URLSearchParams({
    tags: ["order:score", ratingTags[rating], `date:${lastFullDay()}`]
      .filter(Boolean)
      .join(" "),
    limit: "10",
  });
  const posts = await api<ApiPost[]>("/posts.json", params);
  return posts.flatMap(toPost);
}
