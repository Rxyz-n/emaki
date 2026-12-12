"use client";

import { Masonry } from "masonic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type ComponentProps,
  type ReactElement,
  use,
  useSyncExternalStore,
} from "react";
import { SearchBox } from "@/components/form/search-box";
import { Bookmark } from "@/components/icons";
import { TagChip } from "@/components/ui/chip";
import { LinkTabs } from "@/components/ui/link-tabs";
import { RankBadge } from "@/components/ui/rank-badge";
import {
  feedPosts,
  type Post,
  type RankedPost,
  rankedPosts,
  trendingTags,
} from "./sample-data";
import { type HomeView, homeHref, parseHomeView, periods, tabs } from "./view";

const tabLabels = { hot: "Hot", new: "New", top: "Top" };
const periodLabels = { day: "Day", week: "Week", month: "Month" };

const rankingGrid =
  "grid grid-cols-[repeat(auto-fit,minmax(8.125rem,1fr))] gap-4";
// Same column rules as the masonry: at least 12.5rem wide, at most 5 columns.
const postGrid =
  "grid grid-cols-[repeat(auto-fill,minmax(max(12.5rem,(100%-4rem)/5),1fr))] gap-4 [@media(width<=30rem)]:grid-cols-2 [@media(width<=30rem)]:gap-3";

const phoneQuery = "(width <= 30rem)";

function subscribePhone(onChange: () => void) {
  const query = matchMedia(phoneQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

const placeholderTiles = (
  <div className={postGrid}>
    {Array.from({ length: 10 }, (_, index) => (
      <div key={index} className="aspect-[3/4] rounded-2xl bg-card" />
    ))}
  </div>
);

type MasonryCell = ReactElement<{ children: ReactElement<{ index: number }> }>;

// masonic renders cells in search-tree order. Sort them so Tab and screen readers follow the feed.
function MasonryList({
  children,
  ...props
}: Omit<ComponentProps<"div">, "children"> & { children: MasonryCell[] }) {
  return (
    <div {...props}>
      {children.toSorted(
        (a, b) => a.props.children.props.index - b.props.children.props.index,
      )}
    </div>
  );
}

// Outside HomeContent: masonic remounts every card if `render` changes identity.
function PostCard({ data: post }: { data: Post }) {
  const title = `${post.copyright} artwork by ${post.artist}`;
  return (
    <article>
      <div className="group relative">
        <a
          href={`https://danbooru.donmai.us/posts/${post.id}`}
          className="block rounded-2xl"
        >
          {/* unoptimized: SPEC says not to re-host images */}
          <Image
            src={post.imageUrl}
            alt={title}
            width={post.width}
            height={post.height}
            unoptimized
            className="h-auto w-full rounded-2xl bg-card"
          />
        </a>
        {/* Touch screens have no hover, so the button would be an invisible tap target. */}
        <button
          type="button"
          aria-label={`Save ${title}`}
          className="absolute top-2.5 right-2.5 h-8.5 cursor-pointer rounded-full bg-primary px-3.5 font-medium text-primary-foreground opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 active:brightness-90 [@media(hover:none)]:hidden"
        >
          Save
        </button>
      </div>
      <div className="truncate px-1 pt-2 text-xs text-muted-foreground">
        {post.artist}
      </div>
    </article>
  );
}

/** Without `searchParams` it shows the loading state, for the Suspense fallback. */
export function HomeContent({
  searchParams,
}: Partial<Pick<PageProps<"/">, "searchParams">>) {
  const router = useRouter();
  const view = searchParams && parseHomeView(use(searchParams));
  // null on the server: masonic needs the window size, so it only renders after hydration.
  const isPhone = useSyncExternalStore(
    subscribePhone,
    () => matchMedia(phoneQuery).matches,
    () => null,
  );

  const posts =
    view?.tab === "new" ? feedPosts.toSorted((a, b) => b.id - a.id) : feedPosts;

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
        <div className="absolute top-2.5 left-2.5">
          <RankBadge rank={index + 1} />
        </div>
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
        <SearchBox
          label="Search by tag"
          placeholder="Search tags, artists…"
          name="q"
          className="max-w-[40rem] flex-1 max-sm:order-last max-sm:max-w-none max-sm:basis-full"
          onSubmit={(event) => {
            event.preventDefault();
            const query = String(
              new FormData(event.currentTarget).get("q"),
            ).trim();
            if (query) router.push(`/t/${encodeURIComponent(query)}`);
          }}
        />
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
          <TagChip key={tag.name} name={tag.name} category={tag.category} />
        ))}
      </nav>

      {/* Same layout as the default Hot view. */}
      {!view && (
        <div
          role="status"
          aria-label="Loading posts"
          className="animate-pulse motion-reduce:animate-none"
        >
          <div className="mb-7 rounded-[1.25rem] bg-card p-5">
            <div className="mb-4 h-10" />
            <div className={rankingGrid}>
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index}>
                  <div className="aspect-square rounded-2xl bg-accent" />
                  <div className="h-[2.4375rem]" />
                </div>
              ))}
            </div>
          </div>
          <div className="py-3">
            <div className="h-12 w-52 rounded-full bg-accent dark:bg-muted" />
          </div>
          <div className="pt-2">{placeholderTiles}</div>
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
            ) : isPhone === null ? (
              <div
                aria-hidden
                className="animate-pulse motion-reduce:animate-none"
              >
                {placeholderTiles}
              </div>
            ) : (
              // key: masonic caches positions by index, so each tab needs its own grid.
              <Masonry
                key={view.tab}
                items={posts}
                itemKey={(post) => post.id}
                as={MasonryList}
                render={PostCard}
                columnWidth={200}
                maxColumnCount={5}
                columnCount={isPhone ? 2 : undefined}
                columnGutter={isPhone ? 12 : 16}
                role="list"
                tabIndex={-1}
              />
            )}
          </div>
        </main>
      )}
    </>
  );
}
