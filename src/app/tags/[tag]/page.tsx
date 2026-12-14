import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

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
import { FeedSection } from "@/components/widget/feed-section";
import { FadeSuspense, PageFade } from "@/components/widget/page-fade";
import { PostCount } from "@/components/widget/post-count";
import { getFilter, getLayout, getPaging } from "@/lib/advanced-config";
import { decodeTag, linkPreview, tagHref } from "@/lib/utils";
import { getArtist } from "@/services/artists";
import {
  getFeedPage,
  getPreviewImage,
  isTag,
  maxSortedPosts,
  parsePage,
} from "@/services/posts";
import { getPostCount, getTagDescription } from "@/services/tags";

import { RelatedTags } from "./related-tags";

type Props = PageProps<"/tags/[tag]">;

async function getTag(params: Props["params"]) {
  const tag = decodeTag((await params).tag);
  if (!isTag(tag)) notFound();
  const [count, artist] = await Promise.all([
    // If the count can't be loaded, the tag may still exist. `PostCount` logs the error.
    getPostCount(tag).catch(() => undefined),
    getArtist(tag).catch((error) => {
      console.error(error);
      return null;
    }),
  ]);
  if (artist) redirect(tagHref(artist.name, "artist"));
  if (count === null) notFound();
  return tag;
}

/** Danbooru can't sort all posts of a huge tag. */
async function getTopTab(tag: string) {
  // If the count can't be loaded, `PostCount` logs it.
  const count = await getPostCount(tag).catch(() => null);
  return count !== null && count > maxSortedPosts ? "top-month" : "top-all";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tag = await getTag(params);
  const [description, image] = await Promise.all([
    // `Description` logs the error.
    getTagDescription(tag).catch(() => ""),
    getTopTab(tag).then((topTab) => getPreviewImage(topTab, { tag })),
  ]);
  return {
    title: `#${tag} | Emaki`,
    description: description || `Anime art of ${tag.replaceAll("_", " ")}.`,
    ...linkPreview(image),
  };
}

/** Hidden if the tag has no description or it can't be loaded. */
async function Description({ tag }: { tag: string }) {
  const description = await getTagDescription(tag).catch((error) => {
    console.error(error);
    return null;
  });
  if (!description) return null;
  return (
    <p className="mt-3 line-clamp-3 max-w-3xl wrap-anywhere">{description}</p>
  );
}

async function TagContent({ params, searchParams }: Props) {
  const [tag, { tab, page: pageParam }, filter, layout, paging] =
    await Promise.all([
      getTag(params),
      searchParams,
      getFilter(),
      getLayout(),
      getPaging(),
    ]);
  const isNew = tab === "new";
  const page = parsePage(paging, pageParam);
  const feedTab = isNew ? "new" : await getTopTab(tag);
  const query = { ...filter, tag };
  const href = `/tags/${encodeURIComponent(tag)}`;

  return (
    <>
      <Breadcrumb className="mb-4">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/" aria-label="Home" title="Home">
                <Home className="size-3.5" />
              </Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem className="shrink-0">
            <BreadcrumbLink asChild>
              <Link href="/tags">Tags</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>#{tag}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <section className="pb-4">
        <h1 className="text-2xl font-bold wrap-anywhere">#{tag}</h1>
        <div className="mt-1 h-4 text-muted-foreground">
          <Suspense fallback={<Skeleton className="h-full w-24" />}>
            <PostCount tag={tag} />
          </Suspense>
        </div>
        <Suspense fallback={<Skeleton className="mt-3 h-8 max-w-3xl" />}>
          <Description tag={tag} />
        </Suspense>
      </section>
      <RelatedTags tag={tag} />
      <FeedSection
        links={[
          { label: "Top", href, active: !isNew },
          { label: "New", href: `${href}?tab=new`, active: isNew },
        ]}
        tab={feedTab}
        query={query}
        layout={layout}
        page={page}
        firstPage={getFeedPage(feedTab, page ? `${page}` : null, query).catch(
          (error) => {
            console.error(error);
            return null;
          },
        )}
      />
    </>
  );
}

export default function TagPage(props: Props) {
  return (
    <PageFade>
      {/* Right under the header. The home page has no line there. */}
      <Separator />
      <div className="mx-auto max-w-[90rem] px-6 pt-5">
        <FadeSuspense
          fallback={
            // The height keeps the footer out of view until the page loads.
            <div className="min-h-dvh">
              <Skeleton className="mb-4 h-4 w-52" />
              <Skeleton className="h-8 w-56" />
            </div>
          }
        >
          <TagContent {...props} />
        </FadeSuspense>
      </div>
    </PageFade>
  );
}
