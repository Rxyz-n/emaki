export const ratings = ["all", "safe", "nsfw"] as const;
export const postTypes = ["all", "image", "video"] as const;

export type Rating = (typeof ratings)[number];
export type PostType = (typeof postTypes)[number];
export type PostFilter = { rating: Rating; type: PostType };

/** Unknown or missing values fall back to Safe. */
export function parseRating(value: unknown): Rating {
  return ratings.find((rating) => rating === value) ?? "safe";
}

/** Unknown or missing values fall back to All. */
export function parsePostType(value: unknown): PostType {
  return postTypes.find((type) => type === value) ?? "all";
}
