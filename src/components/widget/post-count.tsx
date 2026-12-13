import { getPostCount } from "@/services/tags";

/** Counts every rating, so it can be higher than what the feed shows. Empty if it can't be loaded. */
export async function PostCount({ tag }: { tag: string }) {
  const count = await getPostCount(tag).catch((error) => {
    console.error(error);
    return null;
  });
  if (count === null) return null;
  return `${count.toLocaleString("en-US")} ${count === 1 ? "post" : "posts"}`;
}
