import "server-only";

import { cacheLife } from "next/cache";

import { dtextIntro } from "@/lib/utils";

import { api, lastFullDay } from "./api";

export type TrendingTag = {
  name: string;
  category: "copyright" | "character";
};

// The other categories are left out: the popular general tags are nearly all explicit.
const categories: Record<number, TrendingTag["category"]> = {
  3: "copyright",
  4: "character",
};

/** The 20 most searched series and characters of the last full day. */
export async function getTrendingTags(): Promise<TrendingTag[]> {
  "use cache";
  cacheLife("hours");

  const searches = await api<[name: string, count: number][]>(
    "/explore/posts/searches.json",
    new URLSearchParams({ date: lastFullDay() }),
  );
  const names = searches.map(([name]) => name);
  // The searches come without a category.
  const tags = await api<{ name: string; category: number }[]>(
    "/tags.json",
    new URLSearchParams({
      "search[name_comma]": names.join(","),
      only: "name,category",
      limit: `${names.length}`,
    }),
  );
  const categoryOf = new Map(
    tags.map((tag) => [tag.name, categories[tag.category]]),
  );
  return names
    .flatMap((name) => {
      const category = categoryOf.get(name);
      return category ? [{ name, category }] : [];
    })
    .slice(0, 20);
}

/** How many posts have this tag, in every rating. */
export async function getPostCount(tag: string): Promise<number> {
  "use cache";
  cacheLife("hours");

  const tags = await api<{ post_count: number }[]>(
    "/tags.json",
    new URLSearchParams({ "search[name]": tag, only: "post_count" }),
  );
  return tags[0]?.post_count ?? 0;
}

/** The start of the tag's wiki page on Danbooru, in English. Empty if there is none. */
export async function getTagDescription(tag: string): Promise<string> {
  "use cache";
  cacheLife("days");

  const pages = await api<{ body: string; is_deleted: boolean }[]>(
    "/wiki_pages.json",
    new URLSearchParams({ "search[title]": tag, only: "body,is_deleted" }),
  );
  const page = pages.at(0);
  return page && !page.is_deleted ? dtextIntro(page.body) : "";
}
