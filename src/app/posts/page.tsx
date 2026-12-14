import type { Metadata } from "next";
import Link from "next/link";

import { feedTab, homeLinks, parseHomeView } from "@/app/(home)/view";
import { Home } from "@/components/icons";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { FeedPlaceholder } from "@/components/widget/feed-placeholder";
import { FeedSection } from "@/components/widget/feed-section";
import { FadeSuspense, PageFade } from "@/components/widget/page-fade";
import { getFilter, getLayout, getPaging } from "@/lib/advanced-config";
import { linkPreview } from "@/lib/utils";
import { getFeedPage, getPreviewImage, parsePage } from "@/services/posts";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Posts | Emaki",
    description: "Popular, new and top rated anime art.",
    ...linkPreview(await getPreviewImage("hot")),
  };
}

type Props = Pick<PageProps<"/posts">, "searchParams">;

async function PostsFeed({ searchParams }: Props) {
  const [params, filter, layout, paging] = await Promise.all([
    searchParams,
    getFilter(),
    getLayout(),
    getPaging(),
  ]);
  const view = { ...parseHomeView(params), path: "/posts" as const };
  const tab = feedTab(view);
  const page = parsePage(paging, params.page);

  return (
    <FeedSection
      links={homeLinks(view)}
      tab={tab}
      query={filter}
      layout={layout}
      page={page}
      view={view}
      firstPage={getFeedPage(tab, page ? `${page}` : null, filter).catch(
        (error) => {
          console.error(error);
          return null;
        },
      )}
    />
  );
}

/** The feed of the home page, without the trending tags and the daily ranking. */
export default function PostsPage({ searchParams }: Props) {
  return (
    <PageFade>
      {/* Right under the header, like on the page of a tag. */}
      <Separator />
      <div className="mx-auto max-w-[90rem] px-6 pt-5">
        <Breadcrumb className="mb-2">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/" aria-label="Home" title="Home">
                  <Home className="size-3.5" />
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Posts</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <h1 className="sr-only">Posts</h1>
        <FadeSuspense
          fallback={
            <>
              <Skeleton className="my-3 h-12 w-64 max-w-full rounded-full" />
              {/* Also keeps the footer out of view until the posts load. The saved layout is not known yet. */}
              <div className="pt-2">
                <FeedPlaceholder layout="masonry" />
              </div>
            </>
          }
        >
          <PostsFeed searchParams={searchParams} />
        </FadeSuspense>
      </div>
    </PageFade>
  );
}
