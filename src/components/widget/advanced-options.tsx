"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";

import { saveFeedLayout, savePostType, saveRating } from "@/app/(home)/actions";
import { homeHref, type HomeView } from "@/app/(home)/view";
import { Filter } from "@/components/icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/overlay/popover";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SegmentedControl } from "@/components/widget/segmented-control";
import type { FeedLayout, PostFilter } from "@/lib/advanced-config";

/** What the feed contains (period, rating, type), then how it is shown (layout, loading). */
export function AdvancedOptions({
  rating,
  type,
  layout,
  view,
}: PostFilter & { layout: FeedLayout; view: HomeView }) {
  const router = useRouter();
  const isTop = view.tab === "top";
  const filtered =
    rating !== "safe" || type !== "all" || (isTop && view.period !== "day");

  return (
    <Popover>
      <PopoverTrigger asChild>
        {/* Phones show only the icon, so the sticky bar stays on one line. */}
        <Button
          type="button"
          variant="outline"
          tone="secondary"
          title="Advanced"
          className="relative max-sm:size-9 max-sm:px-0"
        >
          <Filter animated={false} />
          <span className="max-sm:sr-only">Advanced</span>
          {filtered && (
            <span className="absolute top-0 right-0 size-2.5 rounded-full bg-sakura-text ring-2 ring-background">
              <span className="sr-only">, filters on</span>
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Advanced options"
        className="flex w-80 flex-col gap-3"
      >
        {isTop && (
          <>
            <SegmentedControl
              label="Period"
              defaultValue={view.period}
              // Not push: Back could then change the period while this popover is open.
              onValueChange={(period) =>
                router.replace(homeHref({ ...view, period }))
              }
              options={[
                { value: "day", label: "Day" },
                { value: "week", label: "Week" },
                { value: "month", label: "Month" },
              ]}
            />
            <Separator />
          </>
        )}
        <SegmentedControl
          label="Rating"
          defaultValue={rating}
          onValueChange={(rating) => startTransition(() => saveRating(rating))}
          options={[
            { value: "all", label: "All" },
            { value: "safe", label: "Safe" },
            { value: "nsfw", label: "NSFW" },
          ]}
        />
        <SegmentedControl
          label="Type"
          defaultValue={type}
          onValueChange={(type) => startTransition(() => savePostType(type))}
          options={[
            { value: "all", label: "All" },
            { value: "image", label: "Image" },
            { value: "video", label: "Video" },
          ]}
        />
        <Separator />
        <SegmentedControl
          label="Layout"
          defaultValue={layout}
          onValueChange={(layout) =>
            startTransition(() => saveFeedLayout(layout))
          }
          options={[
            { value: "masonry", label: "Masonry" },
            { value: "grid", label: "Grid" },
          ]}
        />
        {/* TODO: build Pages, and save this choice in a cookie too. */}
        <SegmentedControl
          label="Loading"
          defaultValue="infinite"
          options={[
            { value: "infinite", label: "Infinite" },
            { value: "pages", label: "Pages", disabled: true },
          ]}
        />
      </PopoverContent>
    </Popover>
  );
}
