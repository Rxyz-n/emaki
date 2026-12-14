import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { getTrendingTags } from "@/services/tags";

const rowClass = "flex gap-2 p-1";
const tagColors = {
  copyright: "text-tag-copyright",
  character: "text-tag-character",
};

function TrendingRow({ children }: { children: ReactNode }) {
  return (
    <nav
      aria-label="Trending tags"
      className="flex items-center gap-2 pt-1 pb-5"
    >
      <span className="mr-1 text-muted-foreground">Trending:</span>
      {/* The padding inside leaves room for focus outlines. */}
      <ScrollArea
        orientation="horizontal"
        dragToScroll
        className="-m-1 min-w-0 flex-1 *:data-[slot=scroll-area-viewport]:scroll-fade-x"
        scrollbarClassName="hidden"
      >
        {children}
      </ScrollArea>
    </nav>
  );
}

function TrendingTagsPlaceholder() {
  return (
    <div role="status" aria-label="Loading trending tags" className={rowClass}>
      {Array.from({ length: 20 }, (_, index) => (
        <Skeleton key={index} className="h-8 w-28 shrink-0 rounded-full" />
      ))}
    </div>
  );
}

async function TrendingTagsList() {
  const tags = await getTrendingTags().catch((error) => {
    console.error(error);
    return null;
  });

  if (!tags) return null;

  return (
    <TrendingRow>
      <div className={rowClass}>
        {tags.map((tag) => (
          // The scroll margin keeps a focused tag clear of the faded edges.
          // `relative` keeps the `sr-only` text inside the row. Otherwise it makes the page wider.
          <Badge
            key={tag.name}
            asChild
            tone="secondary"
            className={`relative h-8 scroll-mx-8 gap-1.5 rounded-full px-3 text-sm ${tagColors[tag.category]}`}
          >
            <Link href={`/tags/${encodeURIComponent(tag.name)}`}>
              #{tag.name}
              <span className="text-xs font-normal text-muted-foreground">
                {tag.postCount.toLocaleString("en-US", { notation: "compact" })}
                <span className="sr-only"> posts</span>
              </span>
            </Link>
          </Badge>
        ))}
      </div>
    </TrendingRow>
  );
}

/** The most searched tags on Danbooru, in one row that scrolls. Hidden if they can't be loaded. */
export function TrendingTags() {
  return (
    <Suspense
      fallback={
        <TrendingRow>
          <TrendingTagsPlaceholder />
        </TrendingRow>
      }
    >
      <TrendingTagsList />
    </Suspense>
  );
}
