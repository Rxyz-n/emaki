import type { Metadata } from "next";
import { Suspense } from "react";

import { getFeedPage } from "@/services/posts";

import { HomeContent } from "./home-content";
import { parseHomeView } from "./view";

export const metadata: Metadata = { title: "Emaki" };

async function getFirstPage(searchParams: PageProps<"/">["searchParams"]) {
  const { tab } = parseHomeView(await searchParams);
  if (tab === "top") return null;
  try {
    return await getFeedPage(tab, null);
  } catch (error) {
    console.error(error);
    return null;
  }
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="mx-auto max-w-[90rem] px-6">
      <h1 className="sr-only">Emaki</h1>
      <Suspense fallback={<HomeContent />}>
        <HomeContent
          searchParams={searchParams}
          firstPage={getFirstPage(searchParams)}
        />
      </Suspense>
    </div>
  );
}
