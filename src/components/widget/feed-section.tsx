import { Suspense, type ComponentProps } from "react";

import type { HomeView } from "@/app/(home)/view";
import type { FeedLayout, FeedPaging } from "@/lib/advanced-config";
import type { FeedPage, FeedTab, PostQuery } from "@/services/posts";

import { AdvancedOptions } from "./advanced-options";
import { Feed } from "./feed";
import { FeedPagination } from "./feed-pagination";
import { FeedPlaceholder } from "./feed-placeholder";
import { SegmentedLinks } from "./segmented-control";

/**
 * The bar with the tabs and the Advanced button, then the posts.
 * `page`: not in infinite scroll. `view`: only on the home page and `/posts`. `hideArtist`: only on the page of the artist.
 */
export function FeedSection({
  links,
  tab,
  query,
  layout,
  paging,
  page,
  view,
  firstPage,
  hideArtist,
}: {
  links: ComponentProps<typeof SegmentedLinks>["links"];
  tab: FeedTab;
  query: PostQuery;
  layout: FeedLayout;
  paging: FeedPaging;
  page?: number;
  view?: HomeView;
  firstPage: Promise<FeedPage | null>;
  hideArtist?: boolean;
}) {
  const { rating, type, tag } = query;
  const href = links.find((link) => link.active)?.href ?? "/";
  const list = `${tab} ${rating} ${type} ${tag}`;
  return (
    <main id="feed" className="pb-14">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 bg-background/95 py-3 backdrop-blur-sm">
        <SegmentedLinks label="Feed" links={links} />
        <div className="ml-auto">
          <AdvancedOptions
            rating={rating}
            type={type}
            layout={layout}
            paging={paging}
            href={href}
            view={view}
          />
        </div>
      </div>
      <div className="pt-2">
        {/* key: masonic caches positions by index, so each list of posts needs its own grid. */}
        <Suspense
          key={`${list} ${page}`}
          fallback={<FeedPlaceholder layout={layout} />}
        >
          <Feed
            tab={tab}
            {...query}
            page={page}
            layout={layout}
            firstPage={firstPage}
            hideArtist={hideArtist}
          />
        </Suspense>
        {page && (
          <FeedPagination
            key={list}
            href={href}
            page={page}
            tab={tab}
            query={query}
          />
        )}
      </div>
    </main>
  );
}
