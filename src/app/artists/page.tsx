import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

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
import { ShowMoreRows } from "@/components/widget/show-more-rows";
import { getFilter } from "@/lib/advanced-config";
import { linkPreview, tagHref } from "@/lib/utils";
import { getArtists } from "@/services/artists";
import { getHotArtists, getPreviewImage } from "@/services/posts";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Artists | Emaki",
    description: "The artists behind the anime art that is popular right now.",
    ...linkPreview(await getPreviewImage("hot", { index: 2 })),
  };
}

const listClass = "grid gap-x-12 min-[54rem]:grid-cols-2";
// No line under the last row, which has two artists when there are two columns.
const lineClass =
  "border-b last:border-b-0 min-[54rem]:odd:nth-last-2:border-b-0";
const rowClass = "flex items-center gap-4 py-3";
const smallClass = "block truncate text-xs leading-5 text-muted-foreground";

function ArtistListPlaceholder() {
  return (
    <div role="status" aria-label="Loading artists" className={listClass}>
      {Array.from({ length: 30 }, (_, index) => (
        <div key={index} className={`${lineClass} ${rowClass}`}>
          <Skeleton className="size-18 shrink-0 rounded-2xl" />
          <div className="flex-1">
            <Skeleton className="h-5 w-40 max-w-full" />
            <Skeleton className="mt-2.5 h-3 w-56 max-w-full" />
            <Skeleton className="mt-2 h-3 w-32 max-w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

async function ArtistList() {
  const { rating } = await getFilter();
  const hotArtists = await getHotArtists(rating);
  const artists = await getArtists(hotArtists.map(({ name }) => name)).catch(
    (error) => {
      // The rows then show only the name.
      console.error(error);
      return [];
    },
  );
  const artistOf = new Map(artists.map((artist) => [artist.name, artist]));

  return (
    <ShowMoreRows className={listClass}>
      {hotArtists.map(({ name, imageUrl, previewUrl }, index) => {
        const artist = artistOf.get(name);
        return (
          <li key={name} className={`min-w-0 ${lineClass}`}>
            <Link
              href={tagHref(name, "artist")}
              className={`group rounded-md transition-opacity duration-150 ease-[ease] active:opacity-70 ${rowClass}`}
            >
              <span className="size-24 shrink-0 overflow-hidden rounded-2xl">
                {/* unoptimized: SPEC says not to re-host images */}
                <Image
                  src={imageUrl}
                  alt=""
                  width={96}
                  height={96}
                  unoptimized
                  // The first rows can be above the fold.
                  loading={index < 12 ? "eager" : "lazy"}
                  // The small preview shows until the full image covers it.
                  style={{ backgroundImage: `url("${previewUrl}")` }}
                  className="size-full bg-card bg-cover bg-[50%_20%] object-cover object-[50%_20%] transition-[scale] duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:group-hover:scale-105"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-lg font-bold group-hover:text-primary-text">
                  {name}
                </span>
                {artist && artist.otherNames.length > 0 && (
                  <span className={smallClass}>
                    {artist.otherNames.slice(0, 4).join(", ")}
                  </span>
                )}
                {artist && artist.links.length > 0 && (
                  <span className={smallClass}>
                    {artist.links
                      .slice(0, 5)
                      .map(({ site }) => site)
                      .join(" · ")}
                  </span>
                )}
              </span>
              {artist && (
                <span className="shrink-0 text-xs text-muted-foreground">
                  {artist.postCount.toLocaleString("en-US", {
                    notation: "compact",
                  })}{" "}
                  {artist.postCount === 1 ? "post" : "posts"}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ShowMoreRows>
  );
}

export default function ArtistsPage() {
  return (
    <PageFade>
      {/* Right under the header, like on tag pages. */}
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
              <BreadcrumbPage>Artists</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <main>
          <h1 className="text-2xl font-bold">Artists</h1>
          <p className="mt-1 mb-5 text-muted-foreground">
            Behind the posts that are hot right now
          </p>
          <FadeSuspense fallback={<ArtistListPlaceholder />}>
            <ArtistList />
          </FadeSuspense>
        </main>
      </div>
    </PageFade>
  );
}
