import Link from "next/link";
import { Suspense, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getRelatedTags } from "@/services/tags";

import { CollapsedChips } from "./collapsed-chips";

const tagColors = {
  copyright: "text-tag-copyright",
  character: "text-tag-character",
};

const label = <span className="mr-1 text-muted-foreground">Related:</span>;

function RelatedRow({ children }: { children: ReactNode }) {
  return (
    <nav aria-label="Related tags" className="pb-5">
      {children}
    </nav>
  );
}

/** As tall as the collapsed tags with their button. */
function RelatedTagsPlaceholder() {
  return (
    <div role="status" aria-label="Loading related tags" className="h-34">
      <div className="flex max-h-24 flex-wrap items-center gap-2 overflow-hidden">
        {label}
        {Array.from({ length: 30 }, (_, index) => (
          <Skeleton key={index} className="h-8 w-28 rounded-full" />
        ))}
      </div>
    </div>
  );
}

async function RelatedTagsList({ tag }: { tag: string }) {
  const tags = await getRelatedTags(tag).catch((error) => {
    console.error(error);
    return null;
  });

  if (!tags?.length) return null;

  return (
    <RelatedRow>
      <CollapsedChips>
        {label}
        {tags.map(({ name, category, postCount }) => (
          // `relative` keeps the `sr-only` text inside the cut row. Otherwise it makes the page taller.
          <Badge
            key={name}
            asChild
            tone="secondary"
            className={`relative h-8 max-w-full gap-1.5 rounded-full px-3 text-sm first-of-type:max-w-[calc(100%-4.5rem)] ${tagColors[category]}`}
          >
            <Link href={`/tags/${encodeURIComponent(name)}`}>
              {/* Some names are wider than a phone screen. The first one also leaves room for the label. */}
              <span className="truncate">#{name}</span>
              <span className="text-xs font-normal text-muted-foreground">
                {postCount.toLocaleString("en-US", { notation: "compact" })}
                <span className="sr-only"> posts</span>
              </span>
            </Link>
          </Badge>
        ))}
      </CollapsedChips>
    </RelatedRow>
  );
}

/** Series and characters often on the same posts. Hidden if there are none or they can't be loaded. */
export function RelatedTags({ tag }: { tag: string }) {
  return (
    <Suspense
      fallback={
        <RelatedRow>
          <RelatedTagsPlaceholder />
        </RelatedRow>
      }
    >
      <RelatedTagsList tag={tag} />
    </Suspense>
  );
}
