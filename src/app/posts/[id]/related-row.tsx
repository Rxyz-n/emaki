"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";

import { ScrollArea } from "@/components/ui/scroll-area";
import { postTitle } from "@/lib/utils";
import type { RelatedPost } from "@/services/posts";

/** `hideCurrent`: the current post has no image, or a warning covers it. */
export function RelatedRow({
  posts,
  currentId,
  hideCurrent,
}: {
  posts: RelatedPost[];
  currentId: number;
  hideCurrent: boolean;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const currentRef = useRef<HTMLAnchorElement>(null);

  // The row opens at the current post.
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const current = currentRef.current;
    if (!viewport || !current) return;
    const row = viewport.getBoundingClientRect();
    const link = current.getBoundingClientRect();
    viewport.scrollLeft +=
      link.left + link.width / 2 - (row.left + row.width / 2);
  }, []);

  return (
    <nav aria-label="Related posts" className="mt-4">
      <h2 className="font-semibold">
        Related posts
        <span className="ml-1 font-normal text-muted-foreground">
          {posts.length}
        </span>
      </h2>
      {/* The padding leaves room for focus outlines. */}
      <ScrollArea
        orientation="horizontal"
        dragToScroll
        viewportRef={viewportRef}
        className="-mx-1 mt-1 -mb-1 *:data-[slot=scroll-area-viewport]:scroll-fade-x"
        scrollbarClassName="px-1"
      >
        <ol className="flex gap-2 p-1">
          {posts.map((post) => {
            const isCurrent = post.id === currentId;
            return (
              <li key={post.id}>
                <Link
                  ref={isCurrent ? currentRef : undefined}
                  href={`/posts/${post.id}`}
                  aria-label={postTitle(post)}
                  aria-current={isCurrent ? "page" : undefined}
                  className="relative block size-20 overflow-hidden rounded-xl bg-card transition-opacity duration-150 hover:opacity-80 active:opacity-70 aria-[current]:ring-2 aria-[current]:ring-primary-text aria-[current]:ring-offset-2 aria-[current]:ring-offset-background"
                >
                  {post.thumbnailUrl && !(isCurrent && hideCurrent) && (
                    // unoptimized: SPEC says not to re-host images
                    <Image
                      src={post.thumbnailUrl}
                      alt=""
                      fill
                      unoptimized
                      className="object-cover object-top"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ol>
      </ScrollArea>
    </nav>
  );
}
