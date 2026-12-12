import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";

import { parsePostType, parseRating, type PostFilter } from "@/lib/post-filter";
import { getFeedPage } from "@/services/posts";

import { HomeContent } from "./home-content";
import { parseHomeView } from "./view";

export const metadata: Metadata = { title: "Emaki" };

async function getFilter(): Promise<PostFilter> {
  const cookieStore = await cookies();
  return {
    rating: parseRating(cookieStore.get("rating")?.value),
    type: parsePostType(cookieStore.get("type")?.value),
  };
}

async function getFirstPage(
  searchParams: PageProps<"/">["searchParams"],
  filter: Promise<PostFilter>,
) {
  const { tab } = parseHomeView(await searchParams);
  if (tab === "top") return null;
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
          firstPage={getFirstPage(searchParams, filter)}
        />
      </Suspense>
    </div>
  );
}
