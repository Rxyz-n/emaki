import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { ArrowUpRight, Home } from "@/components/icons";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { FeedSection } from "@/components/widget/feed-section";
import { FadeSuspense, PageFade } from "@/components/widget/page-fade";
import { PostCount } from "@/components/widget/post-count";
import { getFilter, getLayout, getPaging } from "@/lib/advanced-config";
import { cn, decodeTag, linkPreview, tagHref } from "@/lib/utils";
import { getArtist, type Artist } from "@/services/artists";
import {
  getBanner,
  getFeedPage,
  getPreviewImage,
  isTag,
  parsePage,
} from "@/services/posts";

import { Banner } from "./banner";

type Props = PageProps<"/artists/[name]">;

const pageClass = "relative mx-auto max-w-[90rem] px-6 pt-5";
// The name starts over the end of the banner.
const belowBannerClass = "pt-24 sm:pt-50";

/** Only the name if the artist can't be loaded. */
async function findArtist(
  params: Props["params"],
): Promise<Pick<Artist, "name"> & Partial<Artist>> {
  const name = decodeTag((await params).name);
  if (!isTag(name)) notFound();
  const artist = await getArtist(name).catch((error) => {
    console.error(error);
    return { name };
  });
  // It can be a tag of another kind, or the old name of an artist.
  if (!artist) redirect(tagHref(name));
  return artist;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name, otherNames = [] } = await findArtist(params);
  const aka = otherNames.slice(0, 4).join(", ");
  return {
    title: `${name} | Emaki`,
    description: `Anime art by ${name}${aka && `, also known as ${aka}`}.`,
    ...linkPreview(await getPreviewImage("top-all", { tag: name })),
  };
}

async function ArtistContent({ params, searchParams }: Props) {
  const [artist, { tab, page: pageParam }, filter, layout, paging] =
    await Promise.all([
      findArtist(params),
      searchParams,
      getFilter(),
      getLayout(),
      getPaging(),
    ]);
  const { name, otherNames = [], links = [], isBanned } = artist;
  const isNew = tab === "new";
  const page = parsePage(paging, pageParam);
  const feedTab = isNew ? "new" : "top-all";
  const query = { ...filter, tag: name };
  const href = tagHref(name, "artist");
  // Starts together with the banner.
  const firstPage = getFeedPage(feedTab, page ? `${page}` : null, query).catch(
    (error) => {
      console.error(error);
      return null;
    },
  );
  const banner = await getBanner(name, filter.rating).catch((error) => {
    console.error(error);
    return null;
  });

  return (
    <>
      {banner && <Banner key={banner.url} {...banner} />}
      <div className={pageClass}>
        <Breadcrumb className="mb-4">
          <BreadcrumbList
            className={cn(
              banner &&
                "w-fit max-w-full rounded-full bg-background/85 px-3 py-1.5 backdrop-blur-sm",
            )}
          >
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
                <Link href="/artists">Artists</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        <section className={cn("pb-5", banner && belowBannerClass)}>
          <h1 className="text-2xl font-bold wrap-anywhere">{name}</h1>
          <div className="mt-1 h-4 text-muted-foreground">
            <Suspense fallback={<Skeleton className="h-full w-24" />}>
              <PostCount tag={name} />
            </Suspense>
          </div>
          {otherNames.length > 0 && (
            <p className="mt-2.5 line-clamp-2 max-w-3xl leading-5 wrap-anywhere text-muted-foreground">
              Also known as {otherNames.join(", ")}
            </p>
          )}
          {links.length > 0 && (
            <ul aria-label="Links" className="mt-4 flex flex-wrap gap-2">
              {links.map(({ site, url }) => (
                <li key={site}>
                  <Button
                    asChild
                    variant="outline"
                    tone="secondary"
                    size="sm"
                    className="px-3.5"
                  >
                    <a href={url} target="_blank" rel="noreferrer">
                      {site}
                      <ArrowUpRight animated={false} className="size-3" />
                    </a>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
        {isBanned ? (
          <main className="border-t py-12 text-center text-muted-foreground">
            Most posts by this artist aren’t available.
          </main>
        ) : (
          <FeedSection
            links={[
              { label: "Top", href, active: !isNew },
              { label: "New", href: `${href}?tab=new`, active: isNew },
            ]}
            tab={feedTab}
            query={query}
            layout={layout}
            page={page}
            firstPage={firstPage}
            hideArtist
          />
        )}
      </div>
    </>
  );
}

export default function ArtistPage(props: Props) {
  return (
    <PageFade>
      {/* Right under the header, like on tag pages. */}
      <Separator />
      <div className="relative">
        <FadeSuspense
          fallback={
            // The height keeps the footer out of view until the page loads.
            <div className={cn(pageClass, "min-h-dvh")}>
              <Skeleton className="h-7 w-52 rounded-full" />
              <div className={cn("mt-4", belowBannerClass)}>
                <Skeleton className="h-8 w-56" />
                <Skeleton className="mt-1 h-4 w-24" />
              </div>
            </div>
          }
        >
          <ArtistContent {...props} />
        </FadeSuspense>
      </div>
    </PageFade>
  );
}
