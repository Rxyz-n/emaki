import { Suspense, type ComponentProps } from "react";

import { periodLinks, type HomeView } from "@/app/(home)/view";
import type { FeedLayout } from "@/lib/advanced-config";
import { pageHref } from "@/lib/utils";
import type { FeedPage, FeedTab, PostQuery } from "@/services/posts";

import { Feed } from "./feed";
import { FeedPagination } from "./feed-pagination";
import { FeedPlaceholder } from "./feed-placeholder";
import { PeriodSelect } from "./period-select";
import { SegmentedLinks } from "./segmented-control";

/**
 * The bar with the tabs, then the posts. The Top tab also has the periods.
 * `page`: not in infinite scroll. `view`: only on the home page and `/posts`. `hideArtist`: only on the page of the artist.
 */
export function FeedSection({
  links,
  tab,
  query,
  layout,
  page,
  view,
  firstPage,
  hideArtist,
}: {
  links: ComponentProps<typeof SegmentedLinks>["links"];
  tab: FeedTab;
  query: PostQuery;
  layout: FeedLayout;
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
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-background/95 py-3 backdrop-blur-sm">
        <SegmentedLinks
          label="Feed"
          // Like the periods, they open at the start of the posts. Otherwise Next.js scrolls to the top of the page.
          links={links.map((link) => ({
            ...link,
            href: pageHref(link.href, 1),
          }))}
        />
        {view?.tab === "top" && (
          <>
            {/* Phones: a menu, so the bar stays on one line. */}
            <PeriodSelect label="Period" links={periodLinks(view)} />
            <div className="max-sm:hidden">
              <SegmentedLinks
                label="Period"
                links={periodLinks(view)}
                // Each period is a request to Danbooru, and most visitors open only one.
                prefetch={false}
              />
            </div>
          </>
        )}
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
