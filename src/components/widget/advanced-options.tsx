"use client";

import { useState, useTransition } from "react";

import { saveOptions } from "@/app/(home)/actions";
import { homeHref, type HomeView, type Period } from "@/app/(home)/view";
import { Filter } from "@/components/icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/overlay/popover";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SegmentedControl } from "@/components/widget/segmented-control";
import type { FeedLayout, FeedPaging, PostFilter } from "@/lib/advanced-config";
import { cn, pageHref } from "@/lib/utils";

type Options = PostFilter & {
  layout: FeedLayout;
  paging: FeedPaging;
  period: Period;
};

const defaults: Options = {
  period: "day",
  rating: "safe",
  type: "all",
  layout: "masonry",
  paging: "infinite",
};

function isSame(a: Options, b: Options) {
  return (
    a.period === b.period &&
    a.rating === b.rating &&
    a.type === b.type &&
    a.layout === b.layout &&
    a.paging === b.paging
  );
}

/** Its choices are a draft until Apply. The popover unmounts it on close, which drops the draft. */
function OptionsForm({
  saved,
  isTop,
  onSave,
}: {
  saved: Options;
  isTop: boolean;
  onSave: (options: Options) => void;
}) {
  const [draft, setDraft] = useState(saved);
  // Only Top shows the period, so the other tabs leave it alone.
  const initial = isTop ? defaults : { ...defaults, period: saved.period };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft);
      }}
      className="flex flex-col gap-3"
    >
      {isTop && (
        <>
          <SegmentedControl
            label="Period"
            defaultValue={saved.period}
            onValueChange={(period) => setDraft({ ...draft, period })}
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
        defaultValue={saved.rating}
        onValueChange={(rating) => setDraft({ ...draft, rating })}
        options={[
          { value: "all", label: "All" },
          { value: "safe", label: "Safe" },
          { value: "nsfw", label: "NSFW" },
        ]}
      />
      <SegmentedControl
        label="Type"
        defaultValue={saved.type}
        onValueChange={(type) => setDraft({ ...draft, type })}
        options={[
          { value: "all", label: "All" },
          { value: "image", label: "Image" },
          { value: "video", label: "Video" },
        ]}
      />
      <Separator />
      <SegmentedControl
        label="Layout"
        defaultValue={saved.layout}
        onValueChange={(layout) => setDraft({ ...draft, layout })}
        options={[
          { value: "masonry", label: "Masonry" },
          { value: "grid", label: "Grid" },
        ]}
      />
      <SegmentedControl
        label="Paging"
        defaultValue={saved.paging}
        onValueChange={(paging) => setDraft({ ...draft, paging })}
        options={[
          { value: "infinite", label: "Infinite" },
          { value: "pages", label: "Pages" },
        ]}
      />
      <div className="flex justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          tone="secondary"
          size="sm"
          disabled={isSame(saved, initial) && isSame(draft, initial)}
          onClick={() => onSave(initial)}
        >
          Reset
        </Button>
        <Button type="submit" size="sm" disabled={isSame(draft, saved)}>
          Apply
        </Button>
      </div>
    </form>
  );
}

/**
 * What the feed contains (period, rating, type), then how it is shown (layout, paging).
 * `href`: the first page of the feed. `view`: only on the home page and `/posts`, for the period of the Top tab.
 */
export function AdvancedOptions({
  rating,
  type,
  layout,
  paging,
  href,
  view,
}: PostFilter & {
  layout: FeedLayout;
  paging: FeedPaging;
  href: string;
  view?: HomeView;
}) {
  const [open, setOpen] = useState(false);
  // Not the `startTransition` of React itself: only this one shows the error page if saving fails.
  const [, startTransition] = useTransition();
  const period = view?.period ?? defaults.period;
  const saved = { period, rating, type, layout, paging };
  const isTop = view?.tab === "top";
  const filtered =
    rating !== defaults.rating ||
    type !== defaults.type ||
    (isTop && period !== defaults.period);

  const save = (options: Options) => {
    setOpen(false);
    if (isSame(options, saved)) return;
    const { period: newPeriod, ...rest } = options;
    // Another layout shows the same posts. Any other change is a new list, so it starts at page 1.
    const samePosts = isSame({ ...options, layout }, saved);
    // The redirect only scrolls if the URL changes.
    if (!samePosts) document.getElementById("feed")?.scrollIntoView();
    const newHref = view ? homeHref({ ...view, period: newPeriod }) : href;
    startTransition(() =>
      saveOptions(rest, samePosts ? undefined : pageHref(newHref, 1)),
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {/* Only the icon where the text does not fit, so the sticky bar stays on one line. The home page and `/posts` have one tab more. */}
        <Button
          type="button"
          variant="outline"
          tone="secondary"
          title="Advanced"
          className={cn(
            "relative",
            view
              ? "max-sm:size-9 max-sm:px-0"
              : "max-[22.5rem]:size-9 max-[22.5rem]:px-0",
          )}
        >
          <Filter animated={false} />
          <span className={view ? "max-sm:sr-only" : "max-[22.5rem]:sr-only"}>
            Advanced
          </span>
          {filtered && (
            <span className="absolute top-0 right-0 size-2.5 rounded-full bg-primary-text ring-2 ring-background">
              <span className="sr-only">, filters on</span>
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Advanced options"
        className="w-80"
      >
        <OptionsForm
          // Starts over if a slow save finishes after the popover was opened again.
          key={Object.values(saved).join()}
          saved={saved}
          isTop={isTop}
          onSave={save}
        />
      </PopoverContent>
    </Popover>
  );
}
