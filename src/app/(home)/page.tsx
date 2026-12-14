import type { Metadata } from "next";
import { Suspense } from "react";

import {
  getFilter,
  getLayout,
  getPaging,
  type FeedPaging,
  type PostFilter,
} from "@/lib/advanced-config";
import { getFeedPage, parsePage } from "@/services/posts";

import { HomeContent } from "./home-content";
import { feedTab, parseHomeView } from "./view";

export const metadata: Metadata = {
  title: "Emaki | Anime art from Danbooru",
  description:
    "Browse popular, new and top rated anime art by series, character and artist.",
};

async function getFirstPage(
  searchParams: PageProps<"/">["searchParams"],
  filter: Promise<PostFilter>,
  paging: Promise<FeedPaging>,
) {
  const params = await searchParams;
  const tab = feedTab(parseHomeView(params));
  const page = parsePage(await paging, params.page);
  try {
    return await getFeedPage(tab, page ? `${page}` : null, await filter);
  } catch (error) {
    console.error(error);
    return null;
  }
}

export default function Home({ searchParams }: PageProps<"/">) {
  const filter = getFilter();
  const paging = getPaging();
  return (
    <div className="mx-auto max-w-[90rem] px-6">
      <h1 className="sr-only">Emaki</h1>
      <Suspense fallback={<HomeContent />}>
        <HomeContent
          searchParams={searchParams}
          filter={filter}
          layout={getLayout()}
          paging={paging}
          firstPage={getFirstPage(searchParams, filter, paging)}
        />
      </Suspense>
    </div>
  );
}
