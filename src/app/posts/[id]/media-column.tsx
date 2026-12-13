"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useState, type CSSProperties } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PostDetails, RelatedPost } from "@/services/posts";

import { PostImage } from "./post-image";
import { PostVideo } from "./post-video";
import { RelatedRow } from "./related-row";

/** Takes the place of the image, which is then not in the page, so the browser does not load it. */
function Notice({
  heading,
  text,
  onShow,
}: {
  heading: string;
  text: string;
  onShow?: () => void;
}) {
  const router = useRouter();
  return (
    <div className="self-center px-6 py-8 text-center">
      <h2 className="text-lg font-bold">{heading}</h2>
      <p className="mt-1.5 text-muted-foreground">{text}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button
          type="button"
          variant="outline"
          tone="secondary"
          // A link opened in a new tab has no page to go back to.
          onClick={() =>
            window.history.length > 1 ? router.back() : router.push("/")
          }
        >
          Go back
        </Button>
        {onShow && (
          <Button
            type="button"
            variant="outline"
            tone="secondary"
            onClick={onShow}
          >
            Show anyway
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * The image or video, with the related posts under it.
 * `warnRating`: covers the image until people choose to see it.
 */
export function MediaColumn({
  id,
  title,
  media,
  width,
  height,
  fileSize,
  warnRating,
  related,
}: Pick<PostDetails, "id" | "media" | "width" | "height" | "fileSize"> & {
  title: string;
  warnRating: PostDetails["rating"] | null;
  related: RelatedPost[];
}) {
  const [shown, setShown] = useState(false);
  // Next.js keeps this page after people leave it. The warning must be back when they return.
  useLayoutEffect(() => () => setShown(false), []);

  const warned = warnRating !== null && !shown;
  const visibleMedia = warned ? null : media;
  // Not fitted to the window: it would be too narrow to see.
  const isTall = height / width > 2.5;

  return (
    <div
      className={cn(
        "min-w-0",
        // The image gets smaller when there are related posts, so that they fit under it.
        related.length
          ? "[--free:calc(100dvh-10.75rem)]"
          : "[--free:calc(100dvh-3rem)]",
        // A sticky tall image would jump when a tag list opens at the end of the page.
        !isTall && "min-[60rem]:sticky min-[60rem]:top-6",
      )}
    >
      <div className="relative grid grid-cols-[minmax(0,1fr)] justify-items-center overflow-hidden rounded-[1.25rem] bg-card *:[grid-area:1/1]">
        {/* Keeps the size of the image while there is a notice, so showing the image moves nothing. */}
        <div
          style={
            {
              "--ratio": width / height,
              aspectRatio: `${width} / ${height}`,
            } as CSSProperties
          }
          className={cn(
            "w-full",
            isTall
              ? "max-w-[44rem]"
              : "min-[60rem]:w-[min(100%,var(--free)*var(--ratio))]",
            !visibleMedia && "max-h-(--free)",
          )}
        >
          {visibleMedia?.type === "image" && (
            <PostImage
              media={visibleMedia}
              title={title}
              width={width}
              height={height}
              fileSize={fileSize}
            />
          )}
          {visibleMedia && visibleMedia.type !== "image" && (
            <PostVideo media={visibleMedia} title={title} />
          )}
        </div>
        {!media ? (
          <Notice
            heading="Image not available"
            text="This post is banned on Danbooru."
          />
        ) : (
          warned && (
            <Notice
              heading={`This post is rated ${warnRating}`}
              text="Your Rating filter is set to Safe."
              onShow={() => setShown(true)}
            />
          )
        )}
      </div>
      {related.length > 0 && (
        <RelatedRow posts={related} currentId={id} hideCurrent={warned} />
      )}
    </div>
  );
}
