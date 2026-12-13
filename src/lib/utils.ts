import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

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

/** Link to one page of the feed at `href`. Opens at the feed, not at the top of the site. */
export function pageHref(href: string, page: number) {
  if (page === 1) return `${href}#feed`;
  return `${href}${href.includes("?") ? "&" : "?"}page=${page}#feed`;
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
