"use client";

import { useState } from "react";

import { Check, Palette } from "@/components/icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/overlay/popover";
import { Button } from "@/components/ui/button";
import { accents, getAccent, setAccent } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** The popover mounts it on open, so it always starts with the current accent. */
function Swatches() {
  const [selected, setSelected] = useState(getAccent);

  return (
    <div role="radiogroup" aria-label="Accent color" className="flex">
      {accents.map((accent) => (
        <label
          key={accent}
          title={accent[0].toUpperCase() + accent.slice(1)}
          className="group flex size-10 cursor-pointer items-center justify-center rounded-full transition-opacity duration-150 active:opacity-70 max-sm:size-11"
        >
          <input
            type="radio"
            name="accent"
            checked={accent === selected}
            onChange={() => {
              setAccent(accent);
              setSelected(accent);
            }}
            className="sr-only"
          />
          <span className="sr-only">{accent}</span>
          <span
            // Gives this dot the colors of its own accent. Sumi has none, so it uses the text color.
            data-accent={accent === "sumi" ? undefined : accent}
            className={cn(
              "flex size-7 items-center justify-center rounded-full outline-offset-2 outline-ring group-has-focus-visible:outline-2",
              accent === "sumi"
                ? "bg-foreground text-background"
                : "bg-primary text-primary-foreground",
            )}
          >
            {accent === selected && (
              <Check animated={false} className="size-4" />
            )}
          </span>
        </label>
      ))}
    </div>
  );
}

/** Changes the accent color. It stays open, so people can try the colors. */
export function AccentPicker() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          tone="secondary"
          size="icon-sm"
          aria-label="Change accent color"
          title="Change accent color"
          className="bg-card max-sm:size-11"
        >
          <Palette animated={false} />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Accent color"
        className="p-1.5"
        // Radix would focus the first color, not the selected one.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement)
            .querySelector<HTMLElement>(":checked")
            ?.focus({ preventScroll: true });
        }}
      >
        <Swatches />
      </PopoverContent>
    </Popover>
  );
}
