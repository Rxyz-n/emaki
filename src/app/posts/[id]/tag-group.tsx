"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, tagHref } from "@/lib/utils";

const shownTags = 12;
// A button that shows only a few more tags is not worth its place.
const maxTags = 15;

/** One category of tags. Hidden if there are none. */
export function TagGroup({
  label,
  names,
  category,
  className,
}: {
  label: string;
  names: string[];
  category?: "artist";
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  if (!names.length) return null;

  const showAll = () => {
    flushSync(() => setExpanded(true));
    // The button is gone, and keyboard users should go on from its place.
    listRef.current
      ?.querySelectorAll("a")
      [shownTags].focus({ preventScroll: true });
  };

  const isCut = names.length > maxTags && !expanded;

  return (
    <div>
      <h2 className="mb-2 text-xs text-muted-foreground">{label}</h2>
      <ul ref={listRef} className="flex flex-wrap gap-1.5">
        {(isCut ? names.slice(0, shownTags) : names).map((name) => (
          <li key={name}>
            <Badge
              asChild
              tone="secondary"
              className={cn(
                "min-h-7 shrink px-2.5 py-1 text-sm wrap-anywhere whitespace-normal",
                className,
              )}
            >
              <Link href={tagHref(name, category)}>#{name}</Link>
            </Badge>
          </li>
        ))}
        {isCut && (
          <li>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="h-7 px-2.5 hover:bg-accent"
              onClick={showAll}
            >
              Show all {names.length}
            </Button>
          </li>
        )}
      </ul>
    </div>
  );
}
