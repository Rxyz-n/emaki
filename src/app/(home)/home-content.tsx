"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, use } from "react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/form/input-group";
import { Bookmark, Search } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { LinkTabs } from "@/components/ui/link-tabs";
import { Skeleton } from "@/components/ui/skeleton";
import type { FeedPage } from "@/services/posts";

import { Feed, FeedPlaceholder, postGrid } from "./feed";
import {
  feedPosts,
  rankedPosts,
  trendingTags,
  type RankedPost,
} from "./sample-data";
import { homeHref, parseHomeView, periods, tabs, type HomeView } from "./view";

const tabLabels = { hot: "Hot", new: "New", top: "Top" };
const periodLabels = { day: "Day", week: "Week", month: "Month" };
const tagColors = {
  general: "text-tag-general",
  copyright: "text-tag-copyright",
};

const rankingGrid =
  "grid grid-cols-[repeat(auto-fit,minmax(8.125rem,1fr))] gap-4";

/** Without props it shows the loading state, for the Suspense fallback. */
export function HomeContent({
  searchParams,
  firstPage,
}: Partial<Pick<PageProps<"/">, "searchParams">> & {
  firstPage?: Promise<FeedPage | null>;
}) {
  const router = useRouter();
  const view = searchParams && parseHomeView(use(searchParams));

  const periodTabs = (view: HomeView, inCard = false) => (
    <LinkTabs
      label="Ranking period"
      inCard={inCard}
      scroll={false}
      tabs={periods.map((period) => ({
        label: periodLabels[period],
        href: homeHref({ ...view, period }),
        active: period === view.period,
      }))}
    />
  );

  const rankCard = (post: RankedPost, index: number) => (
    <a
      key={post.id}
      href={`https://danbooru.donmai.us/posts/${post.id}`}
      className="block min-w-0 rounded-2xl"
    >
      <div className="relative aspect-square">
        {/* unoptimized: SPEC says not to re-host images */}
        <Image
          src={post.imageUrl}
          alt={`${post.copyright} artwork by ${post.artist}`}
          fill
          unoptimized
          preload={index === 0}
          loading={index < 6 ? "eager" : "lazy"}
          className="rounded-2xl bg-accent object-cover object-top"
        />
        <Badge
          tone={index === 0 ? "default" : "secondary"}
          className="absolute top-2.5 left-2.5 size-8 rounded-full text-[0.6875rem] font-bold"
        >
          #{index + 1}
        </Badge>
      </div>
      <div className="truncate pt-2 font-medium">{post.copyright}</div>
      <div className="truncate text-xs text-muted-foreground">
        {post.artist}
      </div>
    </a>
  );

  return (
    <>
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3 pt-5 pb-3">
        <h1 className="text-lg font-bold">
          <Link href="/" className="flex items-center gap-2 rounded-lg">
            <span aria-hidden className="size-7 rounded-lg bg-primary" />
            Emaki
          </Link>
        </h1>
        {/* Phones: the search box takes its own row under the logo and Boards. */}
        <form
          role="search"
          className="max-w-[40rem] flex-1 max-sm:order-last max-sm:max-w-none max-sm:basis-full"
          onSubmit={(event) => {
            event.preventDefault();
            const query = String(
              new FormData(event.currentTarget).get("q"),
            ).trim();
            if (query) router.push(`/t/${encodeURIComponent(query)}`);
          }}
        >
          <InputGroup className="h-11">
            <InputGroupInput
              type="search"
              name="q"
              aria-label="Search by tag"
              placeholder="Search tags, artists…"
              className="h-full"
            />
            <InputGroupAddon>
              <Search className="size-4.5" />
            </InputGroupAddon>
          </InputGroup>
        </form>
        <Link
          href="/boards"
          className="ml-auto flex h-11 items-center gap-2 rounded-full border border-border bg-card px-4.5 font-medium hover:bg-accent active:opacity-70"
        >
          <Bookmark animated={false} className="size-4" />
          Boards
        </Link>
      </header>

      <nav
        aria-label="Trending tags"
        className="flex flex-wrap items-center gap-2 pb-8"
      >
        <span className="mr-1 text-muted-foreground">Trending</span>
        {trendingTags.map((tag) => (
          <Badge
            key={tag.name}
            asChild
            tone="secondary"
            className={`h-8 rounded-full px-3 text-sm ${tagColors[tag.category]}`}
          >
            <Link href={`/t/${encodeURIComponent(tag.name)}`}>#{tag.name}</Link>
          </Badge>
        ))}
      </nav>

      {/* Same layout as the default Hot view. */}
      {!view && (
        <div role="status" aria-label="Loading posts">
          <div className="mb-7 rounded-[1.25rem] bg-card p-5">
            <div className="mb-4 h-10" />
            <div className={rankingGrid}>
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index}>
                  <Skeleton className="aspect-square rounded-2xl" />
                  <div className="h-[2.4375rem]" />
                </div>
              ))}
            </div>
          </div>
          <div className="py-3">
            <Skeleton className="h-12 w-52 rounded-full dark:bg-muted" />
          </div>
          <div className="pt-2">
            <FeedPlaceholder />
          </div>
        </div>
      )}

      {/* The Top tab is the full ranking, so the preview would repeat it. */}
      {view && view.tab !== "top" && (
        <section
          aria-labelledby="ranking-title"
          className="mb-7 rounded-[1.25rem] bg-card p-5"
        >
          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            <h2 id="ranking-title" className="text-lg font-bold">
              Ranking
            </h2>
            {/* Phones: the tabs take their own row under the title and See all. */}
            <div className="max-sm:order-last">{periodTabs(view, true)}</div>
            <Link
              href={homeHref({ ...view, tab: "top" })}
              className="ml-auto rounded-md py-1.5 font-medium text-sakura-text hover:text-foreground active:opacity-70"
            >
              See all
            </Link>
          </div>
          <div className={rankingGrid}>{rankedPosts.map(rankCard)}</div>
        </section>
      )}

      {view && (
        <main className="pb-14">
          <div className="sticky top-0 z-10 flex flex-wrap items-center gap-3 bg-background py-3">
            <LinkTabs
              label="Feed"
              tabs={tabs.map((tab) => ({
                label: tabLabels[tab],
                href: homeHref({ ...view, tab }),
                active: tab === view.tab,
              }))}
            />
            {view.tab === "top" && periodTabs(view)}
            <span className="ml-auto text-xs text-muted-foreground max-sm:hidden">
              SFW only · Source: Danbooru
            </span>
          </div>
          <div className="pt-2">
            {view.tab === "top" ? (
              <div className={postGrid}>
                {[...rankedPosts, ...feedPosts].map(rankCard)}
              </div>
            ) : (
              firstPage && (
                // key: masonic caches positions by index, so each tab needs its own grid.
                <Suspense key={view.tab} fallback={<FeedPlaceholder />}>
                  <Feed tab={view.tab} firstPage={firstPage} />
                </Suspense>
              )
            )}
          </div>
        </main>
      )}
    </>
  );
}
