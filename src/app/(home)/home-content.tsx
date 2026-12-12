import { Suspense, use } from "react";

import { AdvancedOptions } from "@/components/widget/advanced-options";
import { FeedPlaceholder } from "@/components/widget/feed-placeholder";
import { SegmentedLinks } from "@/components/widget/segmented-control";
import type { FeedLayout, PostFilter } from "@/lib/advanced-config";
import type { FeedPage } from "@/services/posts";

import { Feed } from "./feed";
import { Ranking } from "./ranking";
import { TrendingTags } from "./trending-tags";
import { feedTab, homeHref, parseHomeView, tabs } from "./view";

const tabLabels = { hot: "Hot", new: "New", top: "Top" };

/** Without props it shows the loading state, for the Suspense fallback. */
export function HomeContent({
  searchParams,
  filter: filterPromise,
  layout: layoutPromise,
  firstPage,
}: Partial<Pick<PageProps<"/">, "searchParams">> & {
  filter?: Promise<PostFilter>;
  layout?: Promise<FeedLayout>;
  firstPage?: Promise<FeedPage | null>;
}) {
  const view = searchParams && parseHomeView(use(searchParams));
  const filter = filterPromise && use(filterPromise);
  const layout = layoutPromise && use(layoutPromise);

  return (
    <>
      <TrendingTags />

      {/* The Top tab is the full ranking, so the preview would repeat it. */}
      {view && filter && view.tab !== "top" && (
        <Ranking rating={filter.rating} />
      )}

      {view && filter && layout && (
        <main className="pb-14">
          <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 bg-background/95 py-3 backdrop-blur-sm">
            <SegmentedLinks
              label="Feed"
              links={tabs.map((tab) => ({
                label: tabLabels[tab],
                href: homeHref({ ...view, tab }),
                active: tab === view.tab,
              }))}
            />
            <div className="ml-auto">
              <AdvancedOptions {...filter} layout={layout} view={view} />
            </div>
          </div>
          <div className="pt-2">
            {firstPage && (
              // key: masonic caches positions by index, so each list of posts needs its own grid.
              <Suspense
                key={`${feedTab(view)} ${filter.rating} ${filter.type}`}
                fallback={<FeedPlaceholder layout={layout} />}
              >
                <Feed
                  tab={feedTab(view)}
                  {...filter}
                  layout={layout}
                  firstPage={firstPage}
                />
              </Suspense>
            )}
          </div>
        </main>
      )}
    </>
  );
}
