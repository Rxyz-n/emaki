"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import {
  FeedPlaceholder,
  gridClass,
} from "@/components/widget/feed-placeholder";
import { LoadError } from "@/components/widget/load-error";
import { PostCard } from "@/components/widget/post-card";
import { PostMasonry } from "@/components/widget/post-masonry";
import type { FeedLayout, Rating } from "@/lib/advanced-config";
import { pickUnseen } from "@/lib/utils";
import type { Post } from "@/services/posts";

const count = 20;

const storageKey = "seen-posts";

/** Ids from old to new. */
function readSeen(): number[] {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey) ?? "[]");
  } catch {
    // Storage can be blocked. Posts can then show more than once.
    return [];
  }
}

function saveSeen(ids: number[]) {
  const older = readSeen().filter((id) => !ids.includes(id));
  try {
    sessionStorage.setItem(storageKey, JSON.stringify([...older, ...ids]));
  } catch {
    // See readSeen.
  }
}

async function fetchSimilar(id: number, rating: Rating): Promise<Post[]> {
  const response = await fetch(`/api/posts/${id}/similar?rating=${rating}`);
  if (!response.ok)
    throw new Error(`Similar posts request failed: ${response.status}`);
  return pickUnseen(await response.json(), readSeen(), count);
}

/** Hidden if there are no similar posts. */
export function MoreLikeThis({
  id,
  rating,
  layout,
}: {
  id: number;
  rating: Rating;
  layout: FeedLayout;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const {
    data: posts,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["similar", id, rating],
    queryFn: () => fetchSimilar(id, rating),
    // People who come back must find the same posts, not the next unseen ones.
    staleTime: Infinity,
    gcTime: Infinity,
    retry: 1,
  });

  // The post itself was seen too, so other posts should not show it.
  useEffect(() => saveSeen([id]), [id]);

  // Posts only count as seen once people have scrolled to them.
  useEffect(() => {
    const list = listRef.current;
    if (!list || !posts) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        saveSeen(posts.map((post) => post.id));
        observer.disconnect();
      },
      // Not when only the edge of the images is in view.
      { rootMargin: "0px 0px -15%" },
    );
    observer.observe(list);
    return () => observer.disconnect();
  }, [posts]);

  if (posts?.length === 0) return null;
  return (
    <section aria-label="More like this" className="mt-12">
      <h2 className="mb-4 text-lg font-bold">More like this</h2>
      {posts ? (
        <div ref={listRef}>
          {layout === "grid" ? (
            <ul className={gridClass}>
              {posts.map((post, index) => (
                // min-w-0: a long artist name must not widen its column.
                <li key={post.id} className="min-w-0">
                  <PostCard data={post} index={index} square belowFold />
                </li>
              ))}
            </ul>
          ) : (
            <PostMasonry posts={posts} belowFold />
          )}
        </div>
      ) : isError && !isFetching ? (
        <LoadError message="Couldn’t load posts." onRetry={() => refetch()} />
      ) : (
        <div role="status" aria-label="Loading posts">
          {layout === "grid" ? (
            <div className={gridClass}>
              {Array.from({ length: count }, (_, index) => (
                <div key={index}>
                  <Skeleton className="aspect-square rounded-2xl" />
                  {/* The line of text under the image. */}
                  <div className="h-[1.4375rem]" />
                </div>
              ))}
            </div>
          ) : (
            <FeedPlaceholder layout="masonry" />
          )}
        </div>
      )}
    </section>
  );
}
