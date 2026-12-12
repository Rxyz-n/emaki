"use client";

import { startTransition } from "react";

import { savePostType, saveRating } from "@/app/(home)/actions";
import { Filter } from "@/components/icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/overlay/popover";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SegmentedControl } from "@/components/widget/segmented-control";
import type { PostFilter } from "@/lib/post-filter";

/** What the feed contains (rating, type), then how it is shown (layout, loading). */
export function AdvancedOptions({ rating, type }: PostFilter) {
  const filtered = rating !== "safe" || type !== "all";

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
        {/* TODO: build the disabled options, and save each of these two in a cookie too. */}
        <SegmentedControl
          label="Layout"
          defaultValue="masonry"
          options={[
            { value: "masonry", label: "Masonry" },
            { value: "grid", label: "Grid", disabled: true },
          ]}
        />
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
