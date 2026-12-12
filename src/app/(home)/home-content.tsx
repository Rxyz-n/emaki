import Link from "next/link";
import { Suspense, use } from "react";

import { Badge } from "@/components/ui/badge";
import { LinkTabs } from "@/components/ui/link-tabs";
import { AdvancedOptions } from "@/components/widget/advanced-options";
import type { PostFilter } from "@/lib/post-filter";
import type { FeedPage } from "@/services/posts";

import { Feed, FeedPlaceholder } from "./feed";
import { Ranking } from "./ranking";
import { trendingTags } from "./sample-data";
import { homeHref, parseHomeView, periods, tabs, type HomeView } from "./view";

const tabLabels = { hot: "Hot", new: "New", top: "Top" };
const periodLabels = { day: "Day", week: "Week", month: "Month" };
const tagColors = {
  general: "text-tag-general",
  copyright: "text-tag-copyright",
};

/** Without props it shows the loading state, for the Suspense fallback. */
export function HomeContent({
  searchParams,
  filter: filterPromise,
  firstPage,
}: Partial<Pick<PageProps<"/">, "searchParams">> & {
  filter?: Promise<PostFilter>;
  firstPage?: Promise<FeedPage | null>;
}) {
  const view = searchParams && parseHomeView(use(searchParams));
  const filter = filterPromise && use(filterPromise);

  const periodTabs = (view: HomeView) => (
    <LinkTabs
      label="Ranking period"
      scroll={false}
      tabs={periods.map((period) => ({
        label: periodLabels[period],
        href: homeHref({ ...view, period }),
        active: period === view.period,
      }))}
    />
  );

  return (
    <>
      <nav
        aria-label="Trending tags"
        className="flex flex-wrap items-center gap-2 pb-8"
      >
        <span className="mr-1 text-muted-foreground">Trending</span>
        {trendingTags.map((tag) => (
          <Badge
            key={tag.name}
            asChild
            tone="secondary"
            className={`h-8 rounded-full px-3 text-sm ${tagColors[tag.category]}`}
          >
            <Link href={`/t/${encodeURIComponent(tag.name)}`}>#{tag.name}</Link>
          </Badge>
        ))}
      </nav>

      {/* The Top tab is the full ranking, so the preview would repeat it. */}
      {view && filter && view.tab !== "top" && (
        <Ranking rating={filter.rating} />
      )}

      {view && filter && (
        <main className="pb-14">
          <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 bg-background py-3">
            <LinkTabs
              label="Feed"
              tabs={tabs.map((tab) => ({
                label: tabLabels[tab],
                href: homeHref({ ...view, tab }),
                active: tab === view.tab,
              }))}
            />
            {view.tab === "top" && periodTabs(view)}
            <div className="ml-auto">
              <AdvancedOptions {...filter} />
            </div>
          </div>
          <div className="pt-2">
            {/* TODO: show Top in the same masonry as Hot and New, with real data.
            {view.tab === "top" && (
             
                {[...rankedPosts, ...feedPosts].map((post, index) => (
                  <RankCard key={post.id} post={post} index={index} />
                ))}
           
            )} */}
            {view.tab !== "top" && firstPage && (
              // key: masonic caches positions by index, so each list of posts needs its own grid.
              <Suspense
                key={`${view.tab} ${filter.rating} ${filter.type}`}
                fallback={<FeedPlaceholder />}
              >
                <Feed tab={view.tab} {...filter} firstPage={firstPage} />
              </Suspense>
            )}
          </div>
        </main>
      )}
    </>
  );
}
