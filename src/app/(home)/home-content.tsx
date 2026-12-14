import { use } from "react";

import { FeedSection } from "@/components/widget/feed-section";
import type { FeedLayout, FeedPaging, PostFilter } from "@/lib/advanced-config";
import { parsePage, type FeedPage } from "@/services/posts";

import { Ranking } from "./ranking";
import { TrendingTags } from "./trending-tags";
import { feedTab, homeLinks, parseHomeView } from "./view";

/** Without props it shows the loading state, for the Suspense fallback. */
export function HomeContent({
  searchParams,
  filter: filterPromise,
  layout: layoutPromise,
  paging: pagingPromise,
  firstPage,
}: Partial<Pick<PageProps<"/">, "searchParams">> & {
  filter?: Promise<PostFilter>;
  layout?: Promise<FeedLayout>;
  paging?: Promise<FeedPaging>;
  firstPage?: Promise<FeedPage | null>;
}) {
  const view = searchParams && parseHomeView(use(searchParams));
  const filter = filterPromise && use(filterPromise);
  const layout = layoutPromise && use(layoutPromise);
  const paging = pagingPromise && use(pagingPromise);

  return (
    <>
      <TrendingTags />

      {/* Keeps the footer out of view until the rest loads. */}
      {!view && <div className="min-h-dvh" />}

      {/* The Top tab is the full ranking, so the preview would repeat it. */}
      {view && filter && view.tab !== "top" && (
        <Ranking rating={filter.rating} />
      )}

      {view && filter && layout && paging && firstPage && (
        <FeedSection
          links={homeLinks(view)}
          tab={feedTab(view)}
          query={filter}
          layout={layout}
          paging={paging}
          page={parsePage(paging, use(searchParams).page)}
          view={view}
          firstPage={firstPage}
        />
      )}
    </>
  );
}
