import type { Metadata } from "next";

import { FadeSuspense, PageFade } from "@/components/widget/page-fade";
import {
  getFilter,
  getLayout,
  getPaging,
  type FeedPaging,
  type PostFilter,
} from "@/lib/advanced-config";
import { linkPreview, siteUrl } from "@/lib/utils";
import { getFeedPage, getPreviewImage, parsePage } from "@/services/posts";

import { HomeContent } from "./home-content";
import { feedTab, parseHomeView } from "./view";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Emaki | Anime image board",
    description:
      "Browse popular, new and top rated anime art by series, character and artist.",
    // The same image as on `/posts`.
    ...linkPreview(await getPreviewImage("hot")),
  };
}

/** Asks Google to show "Emaki" as the name of the site, not its domain. It only reads this on the home page. */
const websiteJsonLd = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Emaki",
  url: siteUrl,
});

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
    <PageFade>
      <div className="mx-auto max-w-[90rem] px-6">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: websiteJsonLd }}
        />
        <h1 className="sr-only">Emaki</h1>
        <FadeSuspense fallback={<HomeContent />}>
          <HomeContent
            searchParams={searchParams}
            filter={filter}
            layout={getLayout()}
            paging={paging}
            firstPage={getFirstPage(searchParams, filter, paging)}
          />
        </FadeSuspense>
      </div>
    </PageFade>
  );
}
