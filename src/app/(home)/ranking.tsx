import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { LoadError } from "@/components/widget/load-error";
import { MediaBadge } from "@/components/widget/media-badge";
import type { Rating } from "@/lib/advanced-config";
import { getDailyRanking } from "@/services/posts";

import { RankingRow } from "./ranking-row";
import { homeHref } from "./view";

const rowClass = "flex gap-4 px-5 pt-1 pb-4";
// The scroll margin keeps a focused card clear of the faded edges.
const cardClass = "w-50 shrink-0 scroll-mx-8";

function RankingPlaceholder() {
  return (
    <div role="status" aria-label="Loading ranking" className={rowClass}>
      {Array.from({ length: 10 }, (_, index) => (
        <div key={index} className={cardClass}>
          <Skeleton className="aspect-square rounded-2xl" />
          {/* The two lines of text under the image. */}
          <div className="h-[2.4375rem]" />
        </div>
      ))}
    </div>
  );
}

async function RankingList({ rating }: { rating: Rating }) {
  const posts = await getDailyRanking(rating).catch((error) => {
    console.error(error);
    return null;
  });

  if (!posts) return <LoadError message="Couldn’t load posts." />;
  if (!posts.length)
    return (
      <p role="status" className="py-8 text-center text-muted-foreground">
        No posts yet.
      </p>
    );

  return (
    <ol className={rowClass}>
      {posts.map((post, index) => (
        <li key={post.id} className={cardClass}>
          <Link
            href={`/posts/${post.id}`}
            className="group block min-w-0 rounded-2xl"
          >
            <div className="relative aspect-square overflow-hidden rounded-2xl">
              {/* unoptimized: SPEC says not to re-host images */}
              <Image
                src={post.imageUrl}
                alt={`${post.copyright} artwork by ${post.artist}`}
                fill
                unoptimized
                preload={index === 0}
                loading={index < 6 ? "eager" : "lazy"}
                // The small preview shows until the full image covers it.
                style={{ backgroundImage: `url("${post.previewUrl}")` }}
                className="bg-accent bg-cover bg-top object-cover object-top transition-[scale] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-hover:scale-105"
              />
              <Badge
                tone={index === 0 ? "default" : "secondary"}
                className="absolute top-2.5 left-2.5 size-8 rounded-full text-[0.6875rem] font-bold"
              >
                #{index + 1}
              </Badge>
              <MediaBadge isVideo={post.isVideo} duration={post.duration} />
            </div>
            <div className="truncate pt-2 font-medium">{post.copyright}</div>
            <div className="truncate text-xs text-muted-foreground">
              {post.artist}
            </div>
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** Preview of the day's ranking. The full one is the Top tab. */
export function Ranking({ rating }: { rating: Rating }) {
  return (
    <section
      aria-labelledby="ranking-title"
      className="mb-7 rounded-[1.25rem] bg-card p-5"
    >
      <RankingRow
        title={
          <h2 id="ranking-title" className="text-lg font-bold">
            Daily ranking
          </h2>
        }
        action={
          <Link
            href={homeHref({ tab: "top", period: "day" })}
            className="rounded-md py-1.5 font-medium text-sakura-text hover:text-foreground active:opacity-70"
          >
            See all
          </Link>
        }
      >
        <Suspense key={rating} fallback={<RankingPlaceholder />}>
          <RankingList rating={rating} />
        </Suspense>
      </RankingRow>
    </section>
  );
}
