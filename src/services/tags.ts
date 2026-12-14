import "server-only";

import { cacheLife } from "next/cache";

import type { Rating } from "@/lib/advanced-config";
import { dtextIntro } from "@/lib/utils";

import { api, lastFullDay, ratingTags } from "./api";

export type Tag = {
  name: string;
  category: "copyright" | "character";
  /** In every rating. */
  postCount: number;
};

/** Unlike `Tag`, of any category. */
export type TagSuggestion = Omit<Tag, "category"> & {
  category: Tag["category"] | "general" | "artist" | "meta";
};

// The other categories are left out: the popular general tags are nearly all explicit.
const categories: Record<number, Tag["category"]> = {
  3: "copyright",
  4: "character",
};

/** The 20 most searched series and characters of the last full day. */
export async function getTrendingTags(): Promise<Tag[]> {
  "use cache";
  cacheLife("hours");

  const searches = await api<[name: string, count: number][]>(
    "/explore/posts/searches.json",
    new URLSearchParams({ date: lastFullDay() }),
  );
  const names = searches.map(([name]) => name);
  // The searches come without these.
  const tags = await api<
    { name: string; category: number; post_count: number }[]
  >(
    "/tags.json",
    new URLSearchParams({
      "search[name_comma]": names.join(","),
      only: "name,category,post_count",
      limit: `${names.length}`,
    }),
  );
  const tagOf = new Map(tags.map((tag) => [tag.name, tag]));
  const trending = names
    .flatMap((name) => {
      const tag = tagOf.get(name);
      const category = tag && categories[tag.category];
      return category ? [{ name, category, postCount: tag.post_count }] : [];
    })
    .slice(0, 20);
  // An error is not cached, unlike an empty list, which would leave the row blank for an hour.
  if (trending.length === 0) throw new Error("Danbooru sent no tags");
  return trending;
}

/** Up to 30 series and characters that are often on the same posts as this tag, closest first. */
export async function getRelatedTags(tag: string): Promise<Tag[]> {
  "use cache";
  cacheLife("days");

  const { related_tags } = await api<{
    related_tags: {
      tag: { name: string; category: number; post_count: number };
    }[];
  }>(
    "/related_tag.json",
    new URLSearchParams({
      query: tag,
      category: "Copyright,Character",
      // One more than needed, because a series or character is also related to itself.
      limit: "31",
    }),
  );
  return related_tags
    .filter((related) => related.tag.name !== tag)
    .slice(0, 30)
    .map(({ tag: { name, category, post_count } }) => ({
      name,
      category: categories[category],
      postCount: post_count,
    }));
}

export const topTagCategories = ["copyright", "character", "general"] as const;

export type TopTagCategory = (typeof topTagCategories)[number];
export type TopTag = Pick<Tag, "name" | "postCount">;

const categoryIds = { general: 0, copyright: 3, character: 4 };

/** The tags with the most posts, in every rating. `limit`: at most 1000. */
export async function getMostUsedTags(
  category: TopTagCategory,
  limit: number,
): Promise<TopTag[]> {
  "use cache";
  cacheLife("days");

  const tags = await api<{ name: string; post_count: number }[]>(
    "/tags.json",
    new URLSearchParams({
      "search[category]": `${categoryIds[category]}`,
      "search[order]": "count",
      only: "name,post_count",
      limit: `${limit}`,
    }),
  );
  // An error is not cached, unlike an empty list, which would leave the page blank for a day.
  if (tags.length === 0) throw new Error("Danbooru sent no tags");
  return tags.map(({ name, post_count }) => ({ name, postCount: post_count }));
}

async function getGeneralTagsIn(
  rating: Exclude<Rating, "all">,
): Promise<TopTag[]> {
  "use cache";
  cacheLife("days");

  const { related_tags } = await api<{
    related_tags: { tag: { name: string; post_count: number } }[];
  }>(
    "/related_tag.json",
    new URLSearchParams({
      query: ratingTags[rating],
      category: "General",
      limit: "300",
    }),
  );
  if (related_tags.length === 0) throw new Error("Danbooru sent no tags");
  // They come by how common they are in this rating, but the rows show the count in every rating.
  return related_tags
    .map(({ tag }) => ({ name: tag.name, postCount: tag.post_count }))
    .toSorted((a, b) => b.postCount - a.postCount);
}

/**
 * The 300 tags with the most posts, in every rating. Only general tags follow `rating`, because many of them are explicit.
 * Not cached itself, so that the other categories are not cached once per rating.
 */
export async function getTopTags(
  category: TopTagCategory,
  rating: Rating,
): Promise<TopTag[]> {
  return category === "general" && rating !== "all"
    ? getGeneralTagsIn(rating)
    : getMostUsedTags(category, 300);
}

/** The tag with its wiki page, in one request for the tag page. Null if there is no such tag. */
async function getTag(tag: string) {
  "use cache";
  cacheLife("hours");

  const tags = await api<
    {
      post_count: number;
      /** Missing if the tag has no wiki page. */
      wiki_page?: { body: string; is_deleted: boolean };
    }[]
  >(
    "/tags.json",
    new URLSearchParams({
      // Unlike the search for posts, this one does not ignore case.
      "search[name]": tag.toLowerCase(),
      only: "post_count,wiki_page[body,is_deleted]",
    }),
  );
  return tags.at(0) ?? null;
}

/** How many posts have this tag, in every rating. Null if there is no such tag. Old names of a tag exist, with 0 posts. */
export async function getPostCount(tag: string): Promise<number | null> {
  return (await getTag(tag))?.post_count ?? null;
}

/** Like `getPostCount`, for many tags at once. Tags that do not exist are left out. */
export async function getPostCounts(
  names: string[],
): Promise<{ name: string; postCount: number }[]> {
  "use cache";
  cacheLife("days");

  const tags = await api<{ name: string; post_count: number }[]>(
    "/tags.json",
    new URLSearchParams({
      "search[name_comma]": names.join(","),
      only: "name,post_count",
      limit: `${names.length}`,
    }),
  );
  return tags.map(({ name, post_count }) => ({ name, postCount: post_count }));
}

/** The start of the tag's wiki page on Danbooru, in English. Empty if there is none. */
export async function getTagDescription(tag: string): Promise<string> {
  const page = (await getTag(tag))?.wiki_page;
  return page && !page.is_deleted ? dtextIntro(page.body) : "";
}

const suggestionCategories: Record<number, TagSuggestion["category"]> = {
  ...categories,
  0: "general",
  1: "artist",
  5: "meta",
};

/** Up to 10 tags that match the text, best first. Also finds Japanese names, and includes NSFW tags. */
export async function getTagSuggestions(
  text: string,
): Promise<TagSuggestion[]> {
  "use cache";
  cacheLife("hours");

  const suggestions = await api<
    { tag?: { name: string; category: number; post_count: number } }[]
  >(
    "/autocomplete.json",
    new URLSearchParams({
      "search[query]": text,
      "search[type]": "tag_query",
      limit: "10",
    }),
  );
  // Search syntax such as `rating:explicit` comes without a tag.
  return suggestions.flatMap(({ tag }) =>
    tag
      ? [
          {
            name: tag.name,
            category: suggestionCategories[tag.category],
            postCount: tag.post_count,
          },
        ]
      : [],
  );
}
