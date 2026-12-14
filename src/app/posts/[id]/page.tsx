import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Fragment } from "react";

import { ArrowUpRight, Download, Home } from "@/components/icons";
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
import { FadeSuspense, PageFade } from "@/components/widget/page-fade";
import { getFilter, getLayout } from "@/lib/advanced-config";
import {
  cn,
  downloadUrl,
  formatBytes,
  parseDtext,
  postTitle,
  sourceLink,
} from "@/lib/utils";
import {
  getPost,
  getRelatedPosts,
  isPostId,
  type PostDetails,
} from "@/services/posts";

import { ClampedText } from "./clamped-text";
import { MediaColumn } from "./media-column";
import { postMetadata } from "./metadata";
import { MoreLikeThis } from "./more-like-this";
import { StickyDetails } from "./sticky-details";
import { TagGroup } from "./tag-group";

type Props = PageProps<"/posts/[id]">;

const columnsClass =
  "grid gap-6 min-[60rem]:grid-cols-[minmax(0,1fr)_26rem] min-[60rem]:items-start min-[60rem]:gap-10";

async function findPost(params: Props["params"]) {
  const { id } = await params;
  return isPostId(id) ? getPost(Number(id)) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // The page itself shows the error.
  const post = await findPost(params).catch(() => null);
  return post ? postMetadata(post) : { title: "Emaki" };
}

function Commentary({
  title,
  description,
}: NonNullable<PostDetails["commentary"]>) {
  const parts = parseDtext(description);
  return (
    <section
      aria-label="Artist commentary"
      className="mt-5 rounded-[1.25rem] bg-card p-5 leading-5"
    >
      {title && <p className="font-semibold wrap-anywhere">{title}</p>}
      {parts.length > 0 && (
        <div className={cn(title && "mt-1")}>
          <ClampedText>
            {parts.map((part, index) =>
              typeof part === "string" ? (
                part
              ) : (
                <a
                  key={index}
                  href={part.href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary-text underline underline-offset-[0.2em] hover:text-foreground"
                >
                  {part.text}
                </a>
              ),
            )}
          </ClampedText>
        </div>
      )}
    </section>
  );
}

function Information({ post }: { post: PostDetails }) {
  const numberClass = "font-mono tabular-nums";
  return (
    <section className="mt-6 border-t pt-6 leading-5">
      <h2 className="mb-3.5 text-lg font-bold">Information</h2>
      <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-2 *:[dt]:text-muted-foreground">
        <dt>Score</dt>
        <dd className={numberClass}>{post.score.toLocaleString("en-US")}</dd>
        <dt>Favorites</dt>
        <dd className={numberClass}>
          {post.favorites.toLocaleString("en-US")}
        </dd>
        <dt>Rating</dt>
        <dd>{post.rating}</dd>
        <dt>Status</dt>
        <dd className="flex items-center gap-1.5">
          <span
            aria-hidden
            className={cn(
              "size-2 rounded-full",
              post.status === "Active" ? "bg-tag-character" : "bg-tag-artist",
            )}
          />
          {post.status}
        </dd>
        <dt>ID</dt>
        <dd className={numberClass}>
          <a
            href={`https://danbooru.donmai.us/posts/${post.id}`}
            target="_blank"
            rel="noreferrer"
            title="View on Danbooru"
            className="text-primary-text underline underline-offset-[0.2em] hover:text-foreground"
          >
            {post.id}
          </a>
        </dd>
      </dl>
    </section>
  );
}

function Details({ post }: { post: PostDetails }) {
  const source = sourceLink(post.source, post.pixivId);
  // The original of a ugoira is a zip of its frames.
  const fileUrl =
    post.media?.type === "ugoira" ? post.media.url : post.media?.originalUrl;
  return (
    <StickyDetails>
      <h1 className="text-xl font-bold text-balance wrap-anywhere">
        {/* Long artist names break after an underscore. */}
        {postTitle(post)
          .split(/(?<=_)/)
          .map((part, index) => (
            <Fragment key={index}>
              {index > 0 && <wbr />}
              {part}
            </Fragment>
          ))}
      </h1>
      <p className="mt-2.5 flex flex-wrap gap-x-2 gap-y-1 text-muted-foreground *:not-last:after:ml-2 *:not-last:after:content-['·']">
        <span>{post.date}</span>
        <span>
          {post.width} × {post.height}
        </span>
        <span>{post.fileType}</span>
        <span>{formatBytes(post.fileSize)}</span>
      </p>
      {(source || fileUrl) && (
        <div className="mt-5 flex flex-wrap gap-2">
          {source && (
            <Button asChild>
              <a href={source.href} target="_blank" rel="noreferrer">
                {source.label}
                <ArrowUpRight animated={false} className="size-3.5" />
              </a>
            </Button>
          )}
          {fileUrl && (
            <Button asChild variant="outline" tone="secondary" className="px-6">
              <a href={downloadUrl(fileUrl, post.tags)} rel="noreferrer">
                <Download />
                Download
              </a>
            </Button>
          )}
        </div>
      )}
      {post.commentary ? (
        <Commentary {...post.commentary} />
      ) : (
        <Separator className="mt-6" />
      )}
      <section
        aria-label="Tags"
        className={cn("flex flex-col gap-4", post.commentary ? "mt-7" : "mt-6")}
      >
        <TagGroup
          label="Artist"
          names={post.tags.artist}
          category="artist"
          className="text-tag-artist"
        />
        <TagGroup
          label="Copyright"
          names={post.tags.copyright}
          className="text-tag-copyright"
        />
        <TagGroup
          label="Character"
          names={post.tags.character}
          className="text-tag-character"
        />
        <TagGroup
          label="General"
          names={post.tags.general}
          className="text-tag-general"
        />
        <TagGroup label="Meta" names={post.tags.meta} />
      </section>
      <Information post={post} />
    </StickyDetails>
  );
}

async function PostContent({ params }: Pick<Props, "params">) {
  const [post, { rating }, layout] = await Promise.all([
    findPost(params),
    getFilter(),
    getLayout(),
  ]);
  if (!post) notFound();
  const related = await getRelatedPosts(post, rating).catch((error) => {
    console.error(error);
    return [];
  });
  const isNsfw = post.rating === "Questionable" || post.rating === "Explicit";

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
              <Link href="/posts">Posts</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{postTitle(post)}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <main>
        <div className={columnsClass}>
          <MediaColumn
            id={post.id}
            title={postTitle(post)}
            media={post.media}
            width={post.width}
            height={post.height}
            fileSize={post.fileSize}
            warnRating={rating === "safe" && isNsfw ? post.rating : null}
            related={related}
          />
          <Details post={post} />
        </div>
        <MoreLikeThis id={post.id} rating={rating} layout={layout} />
      </main>
    </>
  );
}

function PostPlaceholder() {
  return (
    <div role="status" aria-label="Loading post">
      <Skeleton className="mb-4 h-4 w-72 max-w-full" />
      <div className={columnsClass}>
        <Skeleton className="aspect-[3/4] rounded-[1.25rem] min-[60rem]:aspect-auto min-[60rem]:h-[calc(100dvh-3rem)]" />
        <div>
          <Skeleton className="h-13" />
          <Skeleton className="mt-2.5 h-4 w-64 max-w-full" />
          <div className="mt-5 flex gap-2">
            <Skeleton className="h-9 w-34 rounded-full" />
            <Skeleton className="h-9 w-36 rounded-full" />
          </div>
          <Skeleton className="mt-5 h-32 rounded-[1.25rem]" />
          <Skeleton className="mt-7 h-64" />
        </div>
      </div>
    </div>
  );
}

export default function PostPage({ params }: Props) {
  return (
    <PageFade>
      {/* Right under the header, like on tag pages. */}
      <Separator />
      <div className="mx-auto max-w-[90rem] px-6 pt-5 pb-24">
        <FadeSuspense fallback={<PostPlaceholder />}>
          <PostContent params={params} />
        </FadeSuspense>
      </div>
    </PageFade>
  );
}
