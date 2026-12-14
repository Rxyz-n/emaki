"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { use, useTransition } from "react";

import { resetFilters } from "@/app/(home)/actions";
import { Button } from "@/components/ui/button";
import { FeedPlaceholder } from "@/components/widget/feed-placeholder";
import { LoadError } from "@/components/widget/load-error";
import { PostGrid } from "@/components/widget/post-grid";
import { PostMasonry } from "@/components/widget/post-masonry";
import type { FeedLayout, PostFilter } from "@/lib/advanced-config";
import { emptyFeed } from "@/lib/utils";
import type { FeedPage, FeedTab, Post, PostQuery } from "@/services/posts";

async function fetchFeedPage(
  tab: FeedTab,
  page: string | null,
  { tag, ...filter }: PostQuery,
): Promise<FeedPage> {
  const params = new URLSearchParams({ tab, ...filter });
  if (tag) params.set("tag", tag);
  if (page) params.set("page", page);
  const response = await fetch(`/api/posts?${params}`);
  if (!response.ok) throw new Error(`Feed request failed: ${response.status}`);
  return response.json();
}

// Hot and Top move between requests, so a post can come back on a later page.
function uniquePosts({ pages }: { pages: FeedPage[] }): Post[] {
  const posts = pages.flatMap((page) => page.posts);
  return [...new Map(posts.map((post) => [post.id, post])).values()];
}

function EmptyFeed({ rating, type, page }: PostFilter & { page?: number }) {
  const [resetting, startTransition] = useTransition();
  const { message, canReset } = emptyFeed({ rating, type }, page);
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-8">
      <p className="text-center text-balance text-muted-foreground">
        {message}
      </p>
      {canReset && (
        <Button
          type="button"
          variant="outline"
          tone="secondary"
          size="sm"
          disabled={resetting}
          onClick={() => startTransition(() => resetFilters())}
        >
          Reset filters
        </Button>
      )}
    </div>
  );
}

const loadError = "Couldn’t load posts.";

/**
 * `page`: shows only that page. Without it, scrolling down loads more.
 * `firstPage` resolves to null if the server could not load it: the browser then tries itself.
 */
export function Feed({
  tab,
  rating,
  type,
  tag,
  page,
  layout,
  firstPage,
  hideArtist,
}: PostQuery & {
  tab: FeedTab;
  page?: number;
  layout: FeedLayout;
  firstPage: Promise<FeedPage | null>;
  hideArtist?: boolean;
}) {
  const initialPage = use(firstPage);
  const startPage = page ? `${page}` : null;
  const {
    data: posts,
    isError,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["feed", tab, rating, type, tag, page],
    queryFn: ({ pageParam }) =>
      fetchFeedPage(tab, pageParam, { rating, type, tag }),
    initialPageParam: startPage,
    getNextPageParam: (lastPage) => (page ? null : lastPage.nextPage),
    initialData: initialPage
      ? { pages: [initialPage], pageParams: [startPage] }
      : undefined,
    select: uniquePosts,
    // A refetch could reorder posts that masonic has already placed.
    staleTime: Infinity,
    // Otherwise the loaded pages are gone when people come back from a post after 5 minutes.
    gcTime: Infinity,
    retry: 1,
  });

  if (!posts && isError)
    return <LoadError message={loadError} onRetry={() => refetch()} />;
  if (!posts) return <FeedPlaceholder layout={layout} />;
  if (posts.length === 0)
    return <EmptyFeed rating={rating} type={type} page={page} />;

  const loadMore = () => {
    if (hasNextPage && !isFetching && !isError) fetchNextPage();
  };

  const PostList = layout === "grid" ? PostGrid : PostMasonry;
  return (
    <>
      <PostList
        posts={posts}
        loadingMore={isFetchingNextPage}
        onNearEnd={loadMore}
        hideArtist={hideArtist}
      />
      {/* No scroll anchoring: the browser would keep this in view as posts load above it, and so load more and more. */}
      <div role="status" className="sr-only [overflow-anchor:none]">
        {isFetchingNextPage && "Loading more posts"}
      </div>
      {isError && !isFetching && (
        <LoadError message={loadError} onRetry={() => fetchNextPage()} />
      )}
    </>
  );
}
