import type { Metadata } from "next";
import Link from "next/link";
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
import { FadeSuspense, PageFade } from "@/components/widget/page-fade";
import { SegmentedLinks } from "@/components/widget/segmented-control";
import { ShowMoreRows } from "@/components/widget/show-more-rows";
import { getFilter } from "@/lib/advanced-config";
import { linkPreview, tagHref } from "@/lib/utils";
import { getPreviewImage } from "@/services/posts";
import {
  getTopTags,
  topTagCategories,
  type TopTagCategory,
} from "@/services/tags";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Tags | Emaki",
    description: "The series, characters and themes with the most anime art.",
    ...linkPreview(await getPreviewImage("hot", { index: 1 })),
  };
}

const labels = {
  copyright: "Copyright",
  character: "Character",
  general: "General",
};
const tagColors = {
  copyright: "text-tag-copyright",
  character: "text-tag-character",
  general: "text-tag-general",
};

const listClass =
  "grid gap-x-12 min-[42rem]:grid-cols-2 min-[63rem]:grid-cols-3";
// No line above the first row, which has as many tags as there are columns.
const lineClass =
  "border-t first:border-t-0 min-[42rem]:nth-2:border-t-0 min-[63rem]:nth-3:border-t-0";
const rowClass = "flex h-11 items-center gap-3";

function TagListPlaceholder() {
  return (
    <div role="status" aria-label="Loading tags" className={listClass}>
      {Array.from({ length: 30 }, (_, index) => (
        <div key={index} className={`${lineClass} ${rowClass}`}>
          <Skeleton className="ml-12 h-4 w-40" />
        </div>
      ))}
    </div>
  );
}

async function TagList({ category }: { category: TopTagCategory }) {
  const { rating } = await getFilter();
  const tags = await getTopTags(category, rating);

  return (
    <ShowMoreRows name={`tags-${category}`} className={listClass}>
      {tags.map(({ name, postCount }, index) => (
        <li key={name} className={`min-w-0 ${lineClass}`}>
          <Link
            href={tagHref(name)}
            className={`group rounded-md transition-opacity duration-150 ease-[ease] active:opacity-70 ${rowClass}`}
          >
            <span className="w-9 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
              {index + 1}
            </span>
            <span
              className={`min-w-0 flex-1 truncate font-medium underline-offset-3 group-hover:underline ${tagColors[category]}`}
            >
              {name}
            </span>
            <span className="relative shrink-0 text-xs text-muted-foreground">
              {postCount.toLocaleString("en-US", { notation: "compact" })}
              <span className="sr-only"> posts</span>
            </span>
          </Link>
        </li>
      ))}
    </ShowMoreRows>
  );
}

async function TagTabs({
  searchParams,
}: Pick<PageProps<"/tags">, "searchParams">) {
  const { tab } = await searchParams;
  const category =
    topTagCategories.find((category) => category === tab) ?? "copyright";

  return (
    <>
      <div className="mb-5 flex">
        <SegmentedLinks
          label="Tag categories"
          links={topTagCategories.map((link) => ({
            label: labels[link],
            href: link === "copyright" ? "/tags" : `/tags?tab=${link}`,
            active: link === category,
          }))}
          // Each tab is a request to Danbooru, and most visitors open only one.
          prefetch={false}
        />
      </div>
      {/* key: each tab starts with its own placeholder. */}
      <Suspense key={category} fallback={<TagListPlaceholder />}>
        <TagList category={category} />
      </Suspense>
    </>
  );
}

export default function TagsPage({ searchParams }: PageProps<"/tags">) {
  return (
    <PageFade>
      {/* Right under the header, like on the page of a tag. */}
      <Separator />
      <div className="mx-auto max-w-[90rem] px-6 pt-5 pb-24">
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
            <BreadcrumbItem>
              <BreadcrumbPage>Tags</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <main>
          <h1 className="text-2xl font-bold">Tags</h1>
          <p className="mt-1 mb-5 text-muted-foreground">
            The tags with the most posts
          </p>
          <FadeSuspense
            fallback={
              <>
                <Skeleton className="mb-5 h-12 w-83 max-w-full rounded-full" />
                <TagListPlaceholder />
              </>
            }
          >
            <TagTabs searchParams={searchParams} />
          </FadeSuspense>
        </main>
      </div>
    </PageFade>
  );
}
