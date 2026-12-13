import { Skeleton } from "@/components/ui/skeleton";
import type { FeedLayout } from "@/lib/advanced-config";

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

/**
 * About as tall as a page of posts. If it were shorter than the window, what is below the feed would come
 * into view, and the browser would scroll down with it when the posts load.
 */
export function FeedPlaceholder({ layout }: { layout: FeedLayout }) {
  if (layout === "masonry") {
    return (
      // CSS columns pick the same number and width of columns as masonic.
      <div className="columns-[5_12.5rem] gap-4 [@media(width<=30rem)]:columns-2 [@media(width<=30rem)]:gap-3">
        {[...masonryRatios, ...masonryRatios].map((aspectRatio, index) => (
          <div
            key={index}
            style={{ aspectRatio }}
            className="mb-4 break-inside-avoid [@media(width<=30rem)]:mb-3"
          >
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
