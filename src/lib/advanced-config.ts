import { cookies } from "next/headers";

// The choices in the Advanced popover. Each one is saved in its own cookie.

export const ratings = ["all", "safe", "nsfw"] as const;
export const postTypes = ["all", "image", "video"] as const;
export const feedLayouts = ["masonry", "grid"] as const;
export const feedPagings = ["infinite", "pages"] as const;

export type Rating = (typeof ratings)[number];
export type PostType = (typeof postTypes)[number];
export type PostFilter = { rating: Rating; type: PostType };
export type FeedLayout = (typeof feedLayouts)[number];
export type FeedPaging = (typeof feedPagings)[number];

/** Unknown or missing values fall back to Safe. */
export function parseRating(value: unknown): Rating {
  return ratings.find((rating) => rating === value) ?? "safe";
}

/** Unknown or missing values fall back to All. */
export function parsePostType(value: unknown): PostType {
  return postTypes.find((type) => type === value) ?? "all";
}

/** Unknown or missing values fall back to Masonry. */
export function parseFeedLayout(value: unknown): FeedLayout {
  return feedLayouts.find((layout) => layout === value) ?? "masonry";
}

/** Unknown or missing values fall back to Infinite. */
export function parseFeedPaging(value: unknown): FeedPaging {
  return feedPagings.find((paging) => paging === value) ?? "infinite";
}

export async function getFilter(): Promise<PostFilter> {
  const cookieStore = await cookies();
  return {
    rating: parseRating(cookieStore.get("rating")?.value),
    type: parsePostType(cookieStore.get("type")?.value),
  };
}

export async function getLayout(): Promise<FeedLayout> {
  return parseFeedLayout((await cookies()).get("layout")?.value);
}

export async function getPaging(): Promise<FeedPaging> {
  return parseFeedPaging((await cookies()).get("paging")?.value);
}
