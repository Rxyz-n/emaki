"use client";

import { startTransition, useState } from "react";

import { saveOptions } from "@/app/(home)/actions";
import type { HomeView, Period } from "@/app/(home)/view";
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

type Options = PostFilter & { layout: FeedLayout; period: Period };

const defaults: Options = {
  period: "day",
  rating: "safe",
  type: "all",
  layout: "masonry",
};

function isSame(a: Options, b: Options) {
  return (
    a.period === b.period &&
    a.rating === b.rating &&
    a.type === b.type &&
    a.layout === b.layout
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
      {/* TODO: build Pages, and save this choice in a cookie too. */}
      <SegmentedControl
        label="Paging"
        defaultValue="infinite"
        options={[
          { value: "infinite", label: "Infinite" },
          { value: "pages", label: "Pages", disabled: true },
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
 * `view`: only on the home page, for the period of the Top tab.
 */
export function AdvancedOptions({
  rating,
  type,
  layout,
  view,
}: PostFilter & { layout: FeedLayout; view?: HomeView }) {
  const [open, setOpen] = useState(false);
  const period = view?.period ?? defaults.period;
  const saved = { period, rating, type, layout };
  const isTop = view?.tab === "top";
  const filtered =
    rating !== defaults.rating ||
    type !== defaults.type ||
    (isTop && period !== defaults.period);

  const save = (options: Options) => {
    setOpen(false);
    if (isSame(options, saved)) return;
    const { period: newPeriod, ...rest } = options;
    startTransition(() =>
      saveOptions(
        rest,
        view && newPeriod !== period
          ? { ...view, period: newPeriod }
          : undefined,
      ),
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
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
