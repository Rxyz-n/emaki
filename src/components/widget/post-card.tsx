import Image from "next/image";
import Link from "next/link";

import type { Post } from "@/services/posts";

import { MediaBadge } from "./media-badge";

/** The `data` and `index` props are what masonic passes to its `render` component. */
export function PostCard({
  data: post,
  index,
  square = false,
}: {
  data: Post;
  index: number;
  square?: boolean;
}) {
  const title = `${post.copyright} artwork by ${post.artist}`.trim();
  return (
    <article>
      <div className="group relative">
        <Link
          href={`/posts/${post.id}`}
          className="block overflow-hidden rounded-2xl"
        >
          {/* unoptimized: SPEC says not to re-host images */}
          <Image
            src={post.imageUrl}
            alt={title}
            width={post.width}
            height={post.height}
            unoptimized
            // The first 3 desktop rows can be above the fold.
            loading={index < 15 ? "eager" : "lazy"}
            // The small preview shows until the full image covers it.
            style={{ backgroundImage: `url("${post.previewUrl}")` }}
            className={`h-auto w-full bg-card bg-cover transition-[scale] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-hover:scale-105 ${square ? "aspect-square bg-top object-cover object-top" : ""}`}
          />
          <MediaBadge isVideo={post.isVideo} duration={post.duration} />
        </Link>
        {/* Touch screens have no hover, so the button would be an invisible tap target. */}
        <button
          type="button"
          aria-label={`Save ${title}`}
          className="absolute top-2.5 right-2.5 h-8.5 cursor-pointer rounded-full bg-primary px-3.5 font-medium text-primary-foreground opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 active:brightness-90 [@media(hover:none)]:hidden"
        >
          Save
        </button>
      </div>
      <div className="truncate px-1 pt-2 text-xs text-muted-foreground">
        {post.artist}
      </div>
    </article>
  );
}
