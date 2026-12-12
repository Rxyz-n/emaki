"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { Masonry } from "masonic";
import Image from "next/image";
import Link from "next/link";
import {
  cloneElement,
  createContext,
  use,
  type ComponentProps,
  type CSSProperties,
  type ReactElement,
} from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { MediaBadge } from "@/components/widget/media-badge";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { FeedLayout, PostFilter } from "@/lib/advanced-config";
import type { FeedPage, FeedTab, Post } from "@/services/posts";

const gridClass =
  "grid grid-cols-[repeat(auto-fill,minmax(max(12.5rem,(100%-4rem)/5),1fr))] gap-4 [@media(width<=30rem)]:grid-cols-2 [@media(width<=30rem)]:gap-3";

export function FeedPlaceholder({ layout }: { layout: FeedLayout }) {
  return (
    <div className={gridClass}>
      {Array.from({ length: 10 }, (_, index) => (
        <Skeleton
          key={index}
          className={`rounded-2xl ${layout === "grid" ? "aspect-square" : "aspect-[3/4]"}`}
        />
      ))}
    </div>
  );
}

type MasonryCell = ReactElement<{
  style: CSSProperties;
  children: ReactElement<{ index: number }>;
}>;

// masonic passes no custom props to its container.
const LoadingMore = createContext(false);

/** The lowest cell of each column. Cells that masonic is still measuring have no position. */
function lastCells(cells: MasonryCell[]) {
  const columns = new Map<unknown, MasonryCell>();
  for (const cell of cells) {
    const { left, top } = cell.props.style;
    if (top === undefined) continue;
    const last = columns.get(left);
    if (!last || Number(top) > Number(last.props.style.top))
      columns.set(left, cell);
  }
  return new Set(columns.values());
}

// masonic renders cells in search-tree order. Sort them so Tab and screen readers follow the feed.
function MasonryList({
  children,
  ...props
}: Omit<ComponentProps<"div">, "children"> & { children: MasonryCell[] }) {
  const loadingCells = use(LoadingMore) ? lastCells(children) : null;
  return (
    <div {...props}>
      {children
        .toSorted(
          (a, b) => a.props.children.props.index - b.props.children.props.index,
        )
        .map((cell) =>
          loadingCells?.has(cell)
            ? cloneElement(
                cell,
                undefined,
                cell.props.children,
                // Hangs below the cell, so each column continues without a gap.
                <Skeleton className="absolute inset-x-0 top-full mt-4 aspect-[3/4] rounded-2xl [@media(width<=30rem)]:mt-3" />,
              )
            : cell,
        )}
    </div>
  );
}

// Outside Feed: masonic remounts every card if `render` changes identity.
function PostCard({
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

/** Square cards in even rows, in reading order. */
function PostGrid({
  posts,
  loadingMore,
  onNearEnd,
}: {
  posts: Post[];
  loadingMore: boolean;
  onNearEnd: () => void;
}) {
  return (
    <>
      <ul className={gridClass}>
        {posts.map((post, index) => (
          // min-w-0: a long artist name must not widen its column.
          <li key={post.id} className="min-w-0">
            <PostCard data={post} index={index} square />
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

async function fetchFeedPage(
  tab: FeedTab,
  page: string | null,
  filter: PostFilter,
): Promise<FeedPage> {
  const params = new URLSearchParams({ tab, ...filter });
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

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-8">
      <p className="text-muted-foreground">
        Couldn&rsquo;t load posts from Danbooru.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="h-8 cursor-pointer rounded-full bg-secondary px-3.5 font-medium hover:bg-accent active:opacity-70"
      >
        Try again
      </button>
    </div>
  );
}

/** `firstPage` resolves to null if the server could not load it: the browser then tries itself. */
export function Feed({
  tab,
  rating,
  type,
  layout,
  firstPage,
}: PostFilter & {
  tab: FeedTab;
  layout: FeedLayout;
  firstPage: Promise<FeedPage | null>;
}) {
  const initialPage = use(firstPage);
  // null on the server: masonic needs the window size, so it only renders after hydration.
  const isPhone = useMediaQuery("(width <= 30rem)");
  const {
    data: posts,
    isError,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: ["feed", tab, rating, type],
    queryFn: ({ pageParam }) => fetchFeedPage(tab, pageParam, { rating, type }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialData: initialPage
      ? { pages: [initialPage], pageParams: [null] }
      : undefined,
    select: uniquePosts,
    // A refetch could reorder posts that masonic has already placed.
    staleTime: Infinity,
    retry: 1,
  });

  if (!posts && isError) return <LoadError onRetry={() => refetch()} />;
  if (!posts || (layout === "masonry" && isPhone === null))
    return <FeedPlaceholder layout={layout} />;

  const loadMore = () => {
    if (hasNextPage && !isFetching && !isError) fetchNextPage();
  };

  return (
    <>
      {layout === "grid" ? (
        <PostGrid
          posts={posts}
          loadingMore={isFetchingNextPage}
          onNearEnd={loadMore}
        />
      ) : (
        <LoadingMore value={isFetchingNextPage}>
          <Masonry
            items={posts}
            itemKey={(post) => post.id}
            as={MasonryList}
            render={PostCard}
            columnWidth={200}
            maxColumnCount={5}
            columnCount={isPhone ? 2 : undefined}
            columnGutter={isPhone ? 12 : 16}
            role="list"
            tabIndex={-1}
            onRender={(_, lastIndex) => {
              if (lastIndex >= posts.length - 10) loadMore();
            }}
          />
        </LoadingMore>
      )}
      <div role="status" className="sr-only">
        {isFetchingNextPage && "Loading more posts"}
      </div>
      {isError && !isFetching && <LoadError onRetry={() => fetchNextPage()} />}
    </>
  );
}
