import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { FeedSection } from "@/components/widget/feed-section";
import { getFilter, getLayout } from "@/lib/advanced-config";
import { decodeTag } from "@/lib/utils";
import { getFeedPage, isTag } from "@/services/posts";
import { getPostCount, getTagDescription } from "@/services/tags";

type Props = PageProps<"/tags/[tag]">;

async function getTag(params: Props["params"]) {
  const tag = decodeTag((await params).tag);
  if (!isTag(tag)) notFound();
  return tag;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `#${await getTag(params)} | Emaki` };
}

/** Counts every rating, so it can be higher than what the feed shows. Empty if it can't be loaded. */
async function PostCount({ tag }: { tag: string }) {
  const count = await getPostCount(tag).catch((error) => {
    console.error(error);
    return null;
  });
  if (count === null) return null;
  return `${count.toLocaleString("en-US")} ${count === 1 ? "post" : "posts"}`;
}

/** Hidden if the tag has no description or it can't be loaded. */
async function Description({ tag }: { tag: string }) {
  const description = await getTagDescription(tag).catch((error) => {
    console.error(error);
    return null;
  });
  if (!description) return null;
  return (
    <p className="mb-3 line-clamp-2 max-w-3xl text-[0.875rem]/5 wrap-anywhere">
      {description}
    </p>
  );
}

async function TagContent({ params, searchParams }: Props) {
  const [tag, { tab }, filter, layout] = await Promise.all([
    getTag(params),
    searchParams,
    getFilter(),
    getLayout(),
  ]);
  const isNew = tab === "new";
  const feedTab = isNew ? "new" : "top-all";
  const query = { ...filter, tag };
  const href = `/tags/${encodeURIComponent(tag)}`;

  return (
    <>
      <h1 className="text-2xl font-bold wrap-anywhere">#{tag}</h1>
      <div className="mt-1 mb-3 h-4 text-muted-foreground">
        <Suspense fallback={<Skeleton className="h-full w-24" />}>
          <PostCount tag={tag} />
        </Suspense>
      </div>
      <Suspense fallback={<Skeleton className="mb-3 h-10 max-w-3xl" />}>
        <Description tag={tag} />
      </Suspense>
      <FeedSection
        links={[
          { label: "Top", href, active: !isNew },
          { label: "New", href: `${href}?tab=new`, active: isNew },
        ]}
        tab={feedTab}
        query={query}
        layout={layout}
        firstPage={getFeedPage(feedTab, null, query).catch((error) => {
          console.error(error);
          return null;
        })}
      />
    </>
  );
}

export default function TagPage(props: Props) {
  return (
    <div className="mx-auto max-w-[90rem] px-6">
      <Suspense fallback={<Skeleton className="h-8 w-56" />}>
        <TagContent {...props} />
      </Suspense>
    </div>
  );
}
