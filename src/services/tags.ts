import "server-only";

import { cacheLife } from "next/cache";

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
