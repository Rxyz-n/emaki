import Link from "next/link";

import { Skeleton } from "@/components/ui/skeleton";
import type { FeedLayout } from "@/lib/advanced-config";
import { postTitle } from "@/lib/utils";
import type { Post } from "@/services/posts";

/** The columns of `PostGrid` and its placeholder. */
export const gridClass =
  "grid grid-cols-[repeat(auto-fill,minmax(max(12.5rem,(100%-4rem)/5),1fr))] gap-4 [@media(width<=30rem)]:grid-cols-2 [@media(width<=30rem)]:gap-3";

// Fixed, not random: the server and the browser must render the same heights.
const masonryRatios = [
  "3/4",
  "1/1",
  "2/3",
  "4/5",
  "3/4",
  "2/3",
  "4/3",
  "3/4",
  "1/1",
  "3/5",
  "4/5",
  "2/3",
  "3/4",
  "1/1",
  "2/3",
];

// CSS columns pick the same number and width of columns as masonic.
const masonryClass =
  "columns-[5_12.5rem] gap-4 [@media(width<=30rem)]:columns-2 [@media(width<=30rem)]:gap-3";
const masonryItemClass = "mb-4 break-inside-avoid [@media(width<=30rem)]:mb-3";

/**
 * Stands for posts until masonic can place them, which it only does in the browser.
 * Has their links, because search engines read the HTML from the server.
 */
export function MasonryPlaceholder({ posts }: { posts: Post[] }) {
  return (
    <ul className={masonryClass}>
      {posts.map((post) => (
        <li key={post.id} className={masonryItemClass}>
          <Link
            href={`/posts/${post.id}`}
            // The real card does it right after.
            prefetch={false}
            style={{
              aspectRatio: post.isTall ? "1/3" : `${post.width}/${post.height}`,
            }}
            className="relative block rounded-2xl"
          >
            <Skeleton className="h-full rounded-2xl" />
            <span className="sr-only">{postTitle(post)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * About as tall as a page of posts. If it were shorter than the window, what is below the feed would come
 * into view, and the browser would scroll down with it when the posts load.
 */
export function FeedPlaceholder({ layout }: { layout: FeedLayout }) {
  if (layout === "masonry") {
    return (
      <div className={masonryClass}>
        {[...masonryRatios, ...masonryRatios].map((aspectRatio, index) => (
          <div key={index} style={{ aspectRatio }} className={masonryItemClass}>
            <Skeleton className="h-full rounded-2xl" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={gridClass}>
      {Array.from({ length: 40 }, (_, index) => (
        <Skeleton key={index} className="aspect-square rounded-2xl" />
      ))}
    </div>
  );
}
