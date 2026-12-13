import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";

import { Squares } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { postTitle, tagHref } from "@/lib/utils";
import type { Post } from "@/services/posts";

import { MediaBadge } from "./media-badge";

/** The `data` and `index` props are what masonic passes to its `render` component. */
export function PostCard({
  data: post,
  index,
  square = false,
  belowFold = false,
  hideArtist = false,
}: {
  data: Post;
  index: number;
  square?: boolean;
  /** For lists that are never in the first view. */
  belowFold?: boolean;
  /** For the page of the artist. */
  hideArtist?: boolean;
}) {
  // Only the top of the image shows when it is cut.
  const shape = square
    ? "aspect-square bg-top object-cover object-top"
    : post.isTall
      ? "aspect-[1/3] bg-top object-cover object-top"
      : "";
  return (
    <article>
      <Link
        href={`/posts/${post.id}`}
        className="group relative block overflow-hidden rounded-2xl"
      >
        {/* unoptimized: SPEC says not to re-host images */}
        <Image
          src={post.imageUrl}
          alt={postTitle(post)}
          width={post.width}
          height={post.height}
          unoptimized
          // The first 3 desktop rows can be above the fold.
          loading={index < 15 && !belowFold ? "eager" : "lazy"}
          // The small preview shows until the full image covers it.
          style={{ backgroundImage: `url("${post.previewUrl}")` }}
          className={`h-auto w-full bg-card bg-cover transition-[scale] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-hover:scale-105 ${shape}`}
        />
        {post.hasRelated && (
          <Badge
            tone="secondary"
            className="absolute top-2.5 left-2.5 size-6 px-0"
          >
            <Squares animated={false} />
            <span className="sr-only">Has related posts</span>
          </Badge>
        )}
        <MediaBadge isVideo={post.isVideo} duration={post.duration} />
      </Link>
      {!hideArtist && (
        // The bottom padding keeps the links' padding and focus outline from being cut. The margin takes it back.
        <div className="-mb-1.5 truncate px-1 pt-2 pb-1.5 text-xs text-muted-foreground">
          {post.artists.length === 0 && post.artist}
          {post.artists.map((name, index) => (
            <Fragment key={name}>
              {index > 0 && ", "}
              <Link
                href={tagHref(name, "artist")}
                // Larger than the text, so it is easier to hit.
                className="rounded-sm py-1 transition-[color,opacity] duration-150 ease-[ease] hover:text-foreground focus-visible:outline-offset-0 active:opacity-70"
              >
                {name}
              </Link>
            </Fragment>
          ))}
        </div>
      )}
    </article>
  );
}
