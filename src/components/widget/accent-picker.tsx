"use client";

import { useId, useState } from "react";

import { Check } from "@/components/icons";
import { accents, getAccent, setAccent } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Changes the accent color at once. Only for overlays, which mount it on open: the server does not know the accent. */
export function AccentPicker() {
  const id = useId();
  const [selected, setSelected] = useState(getAccent);

  return (
    <div
      role="radiogroup"
      aria-labelledby={id}
      className="flex items-center gap-3"
    >
      {/* As wide as the labels of `SegmentedControl`, so they line up. */}
      <span id={id} className="min-w-14 text-muted-foreground">
        Color
      </span>
      {/* The margin lines up the first dot, not its larger click area. */}
      <div className="-ml-1.5 flex min-w-0 max-sm:-ml-2">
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
              // Gives this dot the colors of its own accent. Neutral has none, so it uses the text color.
              data-accent={accent === "neutral" ? undefined : accent}
              className={cn(
                "flex size-7.5 items-center justify-center rounded-full outline-offset-2 outline-ring group-has-focus-visible:outline-2",
                accent === "neutral"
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
    </div>
  );
}
