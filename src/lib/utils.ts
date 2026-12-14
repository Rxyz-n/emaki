import { clsx, type ClassValue } from "clsx";
import type { Metadata } from "next";
import { twMerge } from "tailwind-merge";

import type { PostFilter } from "./advanced-config";

/** Joins class names. When two Tailwind classes conflict, the later one wins. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Seconds as `m:ss`. Rounds up, because some videos are shorter than a second. */
export function formatDuration(seconds: number) {
  const total = Math.ceil(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** Danbooru has no longer tags. */
export const maxTagLength = 170;

/** Next.js gives the `tag` param both encoded and already decoded, within one request. */
export function decodeTag(param: string) {
  try {
    return decodeURIComponent(param);
  } catch {
    // Already decoded, with a % of its own, as in `100%_orange_juice`.
    return param;
  }
}

/** Link to the posts with this tag. Artists have their own kind of page. */
export function tagHref(name: string, category?: string) {
  const path = category === "artist" ? "artists" : "tags";
  return `/${path}/${encodeURIComponent(name)}`;
}

/** Link to one page of the feed at `href`. Opens at the feed, not at the top of the site. */
export function pageHref(href: string, page: number) {
  if (page === 1) return `${href}#feed`;
  return `${href}${href.includes("?") ? "&" : "?"}page=${page}#feed`;
}

/** What to say in place of a list without posts. `canReset`: going back to the default filters can help. */
export function emptyFeed({ rating, type }: PostFilter, page = 1) {
  if (page > 1) return { message: "No posts on this page.", canReset: false };
  if (rating === "safe" && type === "all")
    return {
      message: "No Safe posts. Change Rating in Advanced to see more.",
      canReset: false,
    };
  // Nothing is filtered here, and a reset would hide more.
  if (rating === "all" && type === "all")
    return { message: "No posts yet.", canReset: false };
  return { message: "No posts match your filters.", canReset: true };
}

/** Page links to show: always 7 when there are more pages than that, so they don't move around. */
export function pageItems(page: number, lastPage: number): (number | "…")[] {
  if (lastPage <= 7) return Array.from({ length: lastPage }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, "…", lastPage];
  if (page >= lastPage - 3)
    return [1, "…", ...[4, 3, 2, 1, 0].map((left) => lastPage - left)];
  return [1, "…", page - 1, page, page + 1, "…", lastPage];
}

// A heading, a list item or an embedded image.
const notText = String.raw`h\d[.#]|\*|!\w+ #`;
const introEnd = new RegExp(String.raw`\n(?:\s*\n|(?=${notText}))`);
const startsWithoutText = new RegExp(`^(?:${notText})`);

/** The first paragraph of a Danbooru wiki page as plain text. Empty if the page starts with anything else. */
export function dtextIntro(body: string): string {
  const [intro] = body.replaceAll("\r", "").trim().split(introEnd);
  if (startsWithoutText.test(intro)) return "";
  return (
    intro
      .replace(/\[spoilers?\][\s\S]*?\[\/spoilers?\]/gi, "")
      // [[tag|]] shows the tag without its qualifier: [[Steam (platform)|]] is "Steam".
      .replace(/\[\[([^\]|]+?)(?: ?\([^)]*\))?\|\]\]/g, "$1")
      // [[tag|text]], [[tag]], {{search}}
      .replace(/\[\[(?:[^\]|]*\|)?([^\]|]+)\]\]/g, "$1")
      .replace(/\{\{(?:[^}|]*\|)?([^}|]+)\}\}/g, "$1")
      // "text":url, "text":[url]
      .replace(
        /"([^"]+)":(?:\[[^\]]*\]|(?:https?:\/\/|\/|#)\S*[^\s.,;:!?)])/g,
        "$1",
      )
      .replace(/\[\/?(?:b|i|u|s|tn)\]/gi, "")
      .replace(/\s+/g, " ")
      .trim()
  );
}

/** Only in the browser. Resolves when the image can be shown at once. */
export function preloadImage(url: string) {
  const image = document.createElement("img");
  image.src = url;
  return image.decode();
}

/** File sizes as `856 KB` or `18.5 MB`. */
export function formatBytes(bytes: number) {
  const kilobytes = Math.max(Math.round(bytes / 1000), 1);
  if (kilobytes < 1000) return `${kilobytes} KB`;
  const megabytes = (bytes / 1_000_000).toLocaleString("en-US", {
    maximumFractionDigits: 1,
  });
  return `${megabytes} MB`;
}

/** The first posts that were not seen yet. When too few are left, those seen longest ago come back. `seen`: ids from old to new. */
export function pickUnseen<T extends { id: number }>(
  posts: T[],
  seen: number[],
  count: number,
): T[] {
  const lastSeen = new Map(seen.map((id, index) => [id, index]));
  const order = ({ id }: T) => lastSeen.get(id) ?? -1;
  // Sorting keeps posts with the same order in place.
  return posts.toSorted((a, b) => order(a) - order(b)).slice(0, count);
}

/** Without a slash at the end. */
export const siteUrl = "https://emakii.vercel.app";

/** For link previews. */
export const openGraph = {
  siteName: "Emaki",
  type: "website",
  // The page's own path.
  url: "./",
} as const;

/** Metadata that adds an image to link previews. */
export function linkPreview(image: string | undefined): Metadata {
  if (!image) return {};
  return {
    // Replaces all of the layout's `openGraph`.
    openGraph: { ...openGraph, images: [image] },
    twitter: { card: "summary_large_image" },
  };
}

/** Danbooru posts have no title of their own. */
export function postTitle(post: { copyright: string; artist: string }) {
  return `${post.copyright} artwork by ${post.artist}`.trim();
}

/**
 * `?download=1` makes Danbooru send the file as a download: the `download` attribute does nothing on links to another site.
 * Danbooru accepts any name between `__` before the hash. This one is like its own: `__zani_wuthering_waves_drawn_by_re0n__<hash>.jpg`.
 */
export function downloadUrl(
  fileUrl: string,
  tags: Record<"character" | "copyright" | "artist", string[]>,
) {
  // "zani_(wuthering_waves)" is only "zani": the series comes next.
  const characters = new Set(
    tags.character.map((tag) => tag.replace(/_\(.*\)$/, "")),
  );
  const name = [
    // Some posts have dozens, too many for a file name.
    [...characters].slice(0, 3).join(" and "),
    tags.copyright[0],
    tags.artist.length && `drawn by ${tags.artist.slice(0, 3).join(" and ")}`,
  ]
    .filter(Boolean)
    .join(" ")
    .replace(/[^a-z0-9]+/gi, "_")
    .replace(/^_|_$/g, "");
  return `${fileUrl.replace(/[^/]+$/, name ? `__${name}__$&` : "$&")}?download=1`;
}

// The most common sites. Their subdomains count too.
const sourceSites: Record<string, string> = {
  "x.com": "X",
  "twitter.com": "X",
  "postype.com": "Postype",
  "tumblr.com": "Tumblr",
  "nicovideo.jp": "Niconico",
  "lofter.com": "Lofter",
  "bilibili.com": "Bilibili",
  "bsky.app": "Bluesky",
  "xiaohongshu.com": "Rednote",
  "rednote.com": "Rednote",
  "deviantart.com": "DeviantArt",
  "weibo.com": "Weibo",
  "youtube.com": "YouTube",
  "artstation.com": "ArtStation",
  "fanbox.cc": "Fanbox",
};

const pixivHref = (id: number | string) =>
  `https://www.pixiv.net/artworks/${id}`;

/** Where the artist published the work, or null if the source is not a link. */
export function sourceLink(source: string, pixivId: number | null) {
  // The source is then only the image file, which Pixiv blocks.
  if (pixivId) return { label: "View on Pixiv", href: pixivHref(pixivId) };
  if (!/^https?:\/\//i.test(source) || !URL.canParse(source)) return null;
  const site = new URL(source).hostname.split(".").slice(-2).join(".");
  const name = sourceSites[site];
  return { label: name ? `View on ${name}` : "View source", href: source };
}

export type DtextPart = string | { text: string; href: string };

// Only ASCII, because Japanese text often follows a link without a space. Punctuation at the end is not part of it.
const plainUrl = String.raw`https?:\/\/[!#-;=?-~]*[\w/~=&#%+-]`;
const dtextLink = new RegExp(
  [
    String.raw`pixiv #(?<pixivId>\d+)`,
    String.raw`"(?<text>[^"\n]+)":(?:\[(?<url>(?:https?:\/\/|\/)[^\]\s]+)\]|(?<urlAfterText>${plainUrl}))`,
    String.raw`<(?<urlInBrackets>https?:\/\/[^\s<>]+)>`,
    `(?<bareUrl>${plainUrl})`,
  ].join("|"),
  "gi",
);

/** Splits an artist's commentary into text and links. Other markup is dropped, and line breaks stay. */
export function parseDtext(dtext: string): DtextPart[] {
  const text = dtext
    .replaceAll("\r", "")
    // Danbooru adds these links to its own search after artist and Pixiv links.
    .replace(/ ?"»":\[[^\]]*\]/g, "")
    .replace(/\[\/?(?:b|i|u|s)\]/gi, "")
    .replace(/\[\/?(?:quote|tn|spoilers?|expand)\]\n?/gi, "")
    .replace(/^h[1-6]\. */gm, "")
    .trim();

  const parts: DtextPart[] = [];
  let end = 0;
  for (const match of text.matchAll(dtextLink)) {
    const { pixivId, text: label, url, ...urls } = match.groups!;
    const href = pixivId
      ? pixivHref(pixivId)
      : (url ?? urls.urlAfterText ?? urls.urlInBrackets ?? urls.bareUrl);
    if (match.index > end) parts.push(text.slice(end, match.index));
    parts.push({
      text: pixivId
        ? match[0]
        : (label ?? href.replace(/^https?:\/\/(www\.)?/i, "")),
      href: href.startsWith("/") ? `https://danbooru.donmai.us${href}` : href,
    });
    end = match.index + match[0].length;
  }
  if (end < text.length) parts.push(text.slice(end));
  return parts;
}

// Runs as an inline script, so it cannot use anything from outside itself.
function startReloadAtTop() {
  const restore = (mode: ScrollRestoration) => {
    history.scrollRestoration = mode;
  };
  // Set while leaving: after a reload, Chrome decides before any script of the new page runs.
  addEventListener("pagehide", () => restore("manual"));
  // Everything else still needs the position, such as Back from a post. Any earlier, and Chrome would
  // restore it after all, unless people have already scrolled. masonic's list sends scroll events of its own.
  addEventListener("pageshow", () => setTimeout(restore, 0, "auto"));
  addEventListener("scroll", (event) => event.isTrusted && restore("auto"));

  const [load] = performance.getEntriesByType(
    "navigation",
  ) as PerformanceNavigationTiming[];
  if (load?.type !== "reload") restore("auto");
  // `#feed` would scroll too.
  else if (location.hash)
    history.replaceState(null, "", location.pathname + location.search);
}

/** For a `<script>` in `<head>`: after a reload the page starts at the top, not where it was. */
export const reloadScript = `(${startReloadAtTop})()`;
