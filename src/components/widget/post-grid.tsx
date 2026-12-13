"use client";

import { Skeleton } from "@/components/ui/skeleton";
import type { Post } from "@/services/posts";

import { gridClass } from "./feed-placeholder";
import { PostCard } from "./post-card";

/** Square cards in even rows, in reading order. */
export function PostGrid({
  posts,
  loadingMore,
  onNearEnd,
  hideArtist,
}: {
  posts: Post[];
  loadingMore: boolean;
  onNearEnd: () => void;
  hideArtist?: boolean;
}) {
  return (
    <>
      <ul className={gridClass}>
        {posts.map((post, index) => (
          // min-w-0: a long artist name must not widen its column.
          <li key={post.id} className="min-w-0">
            <PostCard
              data={post}
              index={index}
              square
              hideArtist={hideArtist}
            />
          </li>
        ))}
        {loadingMore &&
          Array.from({ length: 10 }, (_, index) => (
            <li key={index} aria-hidden>
              <Skeleton className="aspect-square rounded-2xl" />
            </li>
          ))}
      </ul>
      <div
        // Observes again after each render, so it also reports an end that is still near after a page loads.
        ref={(end) => {
          if (!end) return;
          const observer = new IntersectionObserver(
            ([entry]) => entry.isIntersecting && onNearEnd(),
            { rootMargin: "0px 0px 200%" },
          );
          observer.observe(end);
          return () => observer.disconnect();
        }}
      />
    </>
  );
}
