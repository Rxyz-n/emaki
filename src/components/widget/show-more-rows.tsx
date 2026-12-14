"use client";

import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";

const step = 30;

/** Shows the first 30 rows, with a button that adds 30 more until all are there. */
export function ShowMoreRows({
  className,
  children: rows,
}: {
  className?: string;
  children: ReactNode[];
}) {
  const [count, setCount] = useState(step);
  const listRef = useRef<HTMLUListElement>(null);

  const showMore = () => {
    flushSync(() => setCount(count + step));
    // The button moves down or is gone, and keyboard users should go on from its place.
    listRef.current
      ?.querySelectorAll("a")
      [count].focus({ preventScroll: true });
  };

  return (
    <>
      <ul ref={listRef} className={className}>
        {rows.slice(0, count)}
      </ul>
      {rows.length > count && (
        <Button
          type="button"
          variant="outline"
          tone="secondary"
          className="mx-auto mt-6 flex"
          onClick={showMore}
        >
          Show more
        </Button>
      )}
    </>
  );
}
