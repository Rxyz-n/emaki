"use client";

import Link from "next/link";
import { useId, useState } from "react";

const trackClass = "grid auto-cols-fr grid-flow-col rounded-full bg-accent p-1";
const segmentClass =
  "relative row-start-1 flex items-center justify-center rounded-full font-medium text-muted-foreground transition-[color,opacity] duration-250 ease-[ease] hover:text-foreground active:opacity-70";

/** The background of the selected segment. It slides when `index` changes. */
function Thumb({ index }: { index: number }) {
  return (
    // As wide as one segment, so 100% moves it by exactly one.
    <div
      aria-hidden
      style={{ translate: `${index * 100}%` }}
      className="col-start-1 row-start-1 rounded-full bg-background shadow-sm transition-[translate] duration-250 ease-[cubic-bezier(0.77,0,0.175,1)] motion-reduce:transition-none dark:bg-accent dark:shadow-none"
    />
  );
}

/**
 * Pick one of a few short choices, for use on a `card` or `popover` surface. All segments get the same width.
 * To switch pages use `SegmentedLinks` instead.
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
      <div className={`${trackClass} flex-1 dark:bg-background`}>
        <Thumb index={selected} />
        {options.map((option, index) => (
          <label
            key={option.value}
            style={{ gridColumnStart: index + 1 }}
            className={`${segmentClass} h-8 cursor-pointer px-3 has-checked:text-primary-text has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-disabled:pointer-events-none has-disabled:opacity-50`}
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

/**
 * Looks like `SegmentedControl`, but the choice lives in the URL. For use on the page background.
 * `prefetch={false}`: don't load the data of the other links until they are opened.
 */
export function SegmentedLinks({
  label,
  links,
  scroll,
  prefetch = true,
}: {
  label: string;
  links: { label: string; href: string; active: boolean }[];
  scroll?: boolean;
  prefetch?: boolean;
}) {
  return (
    <nav
      aria-label={label}
      className={`${trackClass} inset-ring inset-ring-border dark:bg-muted`}
    >
      <Thumb index={links.findIndex((link) => link.active)} />
      {links.map((link, index) => (
        <Link
          key={link.label}
          href={link.href}
          scroll={scroll}
          prefetch={prefetch}
          aria-current={link.active ? "page" : undefined}
          style={{ gridColumnStart: index + 1 }}
          className={`${segmentClass} h-10 px-5 aria-[current=page]:text-primary-text`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
