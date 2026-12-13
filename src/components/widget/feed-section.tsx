import { Suspense, type ComponentProps } from "react";

import type { HomeView } from "@/app/(home)/view";
import type { FeedLayout } from "@/lib/advanced-config";
import type { FeedPage, FeedTab, PostQuery } from "@/services/posts";

import { AdvancedOptions } from "./advanced-options";
import { Feed } from "./feed";
import { FeedPlaceholder } from "./feed-placeholder";
import { SegmentedLinks } from "./segmented-control";

/** The bar with the tabs and the Advanced button, then the posts. `view`: only on the home page. */
export function FeedSection({
  links,
  tab,
  query,
  layout,
  view,
  firstPage,
}: {
  links: ComponentProps<typeof SegmentedLinks>["links"];
  tab: FeedTab;
  query: PostQuery;
  layout: FeedLayout;
  view?: HomeView;
  firstPage: Promise<FeedPage | null>;
}) {
  const { rating, type, tag } = query;
  return (
    <main className="pb-14">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 bg-background/95 py-3 backdrop-blur-sm">
        <SegmentedLinks label="Feed" links={links} />
        <div className="ml-auto">
          <AdvancedOptions
            rating={rating}
            type={type}
            layout={layout}
            view={view}
          />
        </div>
      </div>
      <div className="pt-2">
        {/* key: masonic caches positions by index, so each list of posts needs its own grid. */}
        <Suspense
          key={`${tab} ${rating} ${type} ${tag}`}
          fallback={<FeedPlaceholder layout={layout} />}
        >
          <Feed tab={tab} {...query} layout={layout} firstPage={firstPage} />
        </Suspense>
      </div>
    </main>
  );
}
