"use client";

import { useId, useState } from "react";

/**
 * Pick one of a few short choices, for use on a `card` or `popover` surface. All segments get the same width.
 * To switch pages use `LinkTabs` instead.
 */
export function SegmentedControl<Value extends string>({
  label,
  options,
  defaultValue,
  onValueChange,
}: {
  label: string;
  options: { value: Value; label: string; disabled?: boolean }[];
  defaultValue: Value;
  onValueChange?: (value: Value) => void;
}) {
  const id = useId();
  const [value, setValue] = useState(defaultValue);
  const selected = options.findIndex((option) => option.value === value);

  return (
    <div
      role="radiogroup"
      aria-labelledby={id}
      className="flex items-center gap-3"
    >
      {/* Same width for short labels, so stacked controls line up. */}
      <span id={id} className="min-w-14 text-muted-foreground">
        {label}
      </span>
      <div className="grid flex-1 auto-cols-fr grid-flow-col rounded-full bg-accent p-1 dark:bg-background">
        {/* As wide as one segment, so 100% moves it by exactly one. */}
        <div
          aria-hidden
          style={{ translate: `${selected * 100}%` }}
          className="col-start-1 row-start-1 rounded-full bg-background shadow-sm transition-[translate] duration-250 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none dark:bg-accent dark:shadow-none"
        />
        {options.map((option, index) => (
          <label
            key={option.value}
            style={{ gridColumnStart: index + 1 }}
            className="relative row-start-1 flex h-8 cursor-pointer items-center justify-center rounded-full px-3 font-medium text-muted-foreground transition-[color,opacity] duration-250 ease-[ease] hover:text-foreground active:opacity-70 has-checked:text-sakura-text has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-disabled:pointer-events-none has-disabled:opacity-50"
          >
            <input
              type="radio"
              name={id}
              value={option.value}
              checked={option.value === value}
              disabled={option.disabled}
              onChange={() => {
                setValue(option.value);
                onValueChange?.(option.value);
              }}
              className="sr-only"
            />
            {option.label}
          </label>
        ))}
      </div>
    </div>
  );
}
