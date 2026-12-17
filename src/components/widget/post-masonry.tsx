"use client";

import { Masonry } from "masonic";
import {
  cloneElement,
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactElement,
} from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { Post } from "@/services/posts";

import { MasonryPlaceholder } from "./feed-placeholder";
import { PostCard } from "./post-card";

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
  style,
  ...props
}: Omit<ComponentProps<"div">, "children"> & { children: MasonryCell[] }) {
  const loadingCells = use(LoadingMore) ? lastCells(children) : null;
  // masonic sets a fixed height without the skeletons. This makes room for one below the longest column,
  // or they would cover the footer. The height already includes the gap.
  const skeletonHeight = (Number(children[0]?.props.style.width ?? 0) * 4) / 3;
  return (
    <div
      {...props}
      style={loadingCells ? { ...style, marginBottom: skeletonHeight } : style}
    >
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

/**
 * The distance from the top of the page to the list. masonic only measures it when the window changes size.
 * If the content above grew, it would remove cards that are still in view.
 */
function useListOffset(isReady: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState<number>();

  useEffect(() => {
    const list = ref.current;
    if (!list) return;
    // Content above the list can't change height without the page changing too.
    const observer = new ResizeObserver(() => {
      // Next.js hides this page after people leave it, and everything measures 0.
      if (!list.offsetWidth) return;
      setOffset(Math.round(list.getBoundingClientRect().top + window.scrollY));
    });
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [isReady]);

  return [ref, offset] as const;
}

function PostCardBelowFold(props: ComponentProps<typeof PostCard>) {
  return <PostCard {...props} belowFold />;
}

function PostCardWithoutArtist(props: ComponentProps<typeof PostCard>) {
  return <PostCard {...props} hideArtist />;
}

/**
 * Cards keep the shape of their image. Scrolls with the window, not with a parent element.
 *
 * Give each list of posts its own `key`: masonic caches positions by index.
 */
export function PostMasonry({
  posts,
  loadingMore = false,
  onNearEnd,
  belowFold = false,
  hideArtist = false,
}: {
  posts: Post[];
  loadingMore?: boolean;
  onNearEnd?: () => void;
  /** For lists that are never in the first view. */
  belowFold?: boolean;
  hideArtist?: boolean;
}) {
  // null on the server: masonic needs the window size, so it only renders after hydration.
  const isPhone = useMediaQuery("(width <= 30rem)");
  const [listRef, offset] = useListOffset(isPhone !== null);

  // Next.js hides this page after people leave it, and masonic misses any scrolling until they return.
  // Without this, opening the page again at the top shows the cards of the old position.
  useEffect(() => {
    // Waits a frame: on Back, the browser has not restored the position yet, and the feed would flash empty.
    const frame = requestAnimationFrame(() =>
      window.dispatchEvent(new Event("scroll")),
    );
    return () => cancelAnimationFrame(frame);
  }, []);

  if (isPhone === null) return <MasonryPlaceholder posts={posts} />;

  return (
    <LoadingMore value={loadingMore}>
      <div ref={listRef}>
        <Masonry
          // Replaces masonic's own measurement. Its types leave this prop out.
          {...(offset !== undefined && { offset })}
          items={posts}
          itemKey={(post) => post.id}
          as={MasonryList}
          // Not an inline function: masonic remounts every card if `render` changes identity.
          render={
            belowFold
              ? PostCardBelowFold
              : hideArtist
                ? PostCardWithoutArtist
                : PostCard
          }
          columnWidth={200}
          maxColumnCount={5}
          columnCount={isPhone ? 2 : undefined}
          columnGutter={isPhone ? 12 : 16}
          role="list"
          tabIndex={-1}
          onRender={(_, lastIndex) => {
            if (lastIndex >= posts.length - 10) onNearEnd?.();
          }}
        />
      </div>
    </LoadingMore>
  );
}
