"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { homeHref, type HomeView, type Period } from "@/app/(home)/view";
import { Filter } from "@/components/icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/overlay/popover";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/widget/segmented-control";
import { pageHref } from "@/lib/utils";

const defaultPeriod: Period = "day";

/** Its choice is a draft until Apply. The popover unmounts it on close, which drops the draft. */
function PeriodForm({
  saved,
  onSave,
}: {
  saved: Period;
  onSave: (period: Period) => void;
}) {
  const [draft, setDraft] = useState(saved);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft);
      }}
      className="flex flex-col gap-3"
    >
      <SegmentedControl
        label="Period"
        defaultValue={saved}
        onValueChange={setDraft}
        options={[
          { value: "day", label: "Day" },
          { value: "week", label: "Week" },
          { value: "month", label: "Month" },
        ]}
      />
      <div className="flex justify-end gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          tone="secondary"
          size="sm"
          disabled={saved === defaultPeriod && draft === defaultPeriod}
          onClick={() => onSave(defaultPeriod)}
        >
          Reset
        </Button>
        <Button type="submit" size="sm" disabled={draft === saved}>
          Apply
        </Button>
      </div>
    </form>
  );
}

/** The period of the Top tab, on the home page and `/posts`. Everything else is in the Settings dialog. */
export function AdvancedOptions({ view }: { view: HomeView }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const save = (period: Period) => {
    setOpen(false);
    // Another period is a new list, so it starts at page 1.
    if (period !== view.period)
      router.replace(pageHref(homeHref({ ...view, period }), 1));
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {/* Phones: only the icon, so the sticky bar stays on one line. */}
        <Button
          type="button"
          variant="outline"
          tone="secondary"
          title="Advanced"
          className="max-sm:size-9 max-sm:px-0"
        >
          <Filter animated={false} />
          <span className="max-sm:sr-only">Advanced</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Advanced options"
        className="w-80"
      >
        <PeriodForm
          // Starts over if a slow change finishes after the popover was opened again.
          key={view.period}
          saved={view.period}
          onSave={save}
        />
      </PopoverContent>
    </Popover>
  );
}
