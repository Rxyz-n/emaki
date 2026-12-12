import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";

import {
  parseFeedLayout,
  parsePostType,
  parseRating,
  type FeedLayout,
  type PostFilter,
} from "@/lib/advanced-config";
import { getFeedPage } from "@/services/posts";

import { HomeContent } from "./home-content";
import { feedTab, parseHomeView } from "./view";

export const metadata: Metadata = { title: "Emaki" };

async function getFilter(): Promise<PostFilter> {
  const cookieStore = await cookies();
  return {
    rating: parseRating(cookieStore.get("rating")?.value),
    type: parsePostType(cookieStore.get("type")?.value),
  };
}

async function getLayout(): Promise<FeedLayout> {
  return parseFeedLayout((await cookies()).get("layout")?.value);
}

async function getFirstPage(
  searchParams: PageProps<"/">["searchParams"],
  filter: Promise<PostFilter>,
) {
  const tab = feedTab(parseHomeView(await searchParams));
  try {
    return await getFeedPage(tab, null, await filter);
  } catch (error) {
    console.error(error);
    return null;
  }
}

export default function Home({ searchParams }: PageProps<"/">) {
  const filter = getFilter();
  return (
    <div className="mx-auto max-w-[90rem] px-6">
      <h1 className="sr-only">Emaki</h1>
      <Suspense fallback={<HomeContent />}>
        <HomeContent
          searchParams={searchParams}
          filter={filter}
          layout={getLayout()}
          firstPage={getFirstPage(searchParams, filter)}
        />
      </Suspense>
    </div>
  );
}
