"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Cuts its text after 6 lines, with a button that shows the rest. No button if everything fits. */
export function ClampedText({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const [fits, setFits] = useState(true);
  const textRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const text = textRef.current;
    // Nothing is cut while expanded, so there is nothing to compare.
    if (!text || expanded) return;
    const observer = new ResizeObserver(() => {
      // Next.js hides this page after people leave it.
      if (!text.clientHeight) return;
      // 1px: the heights are rounded.
      setFits(text.scrollHeight <= text.clientHeight + 1);
    });
    observer.observe(text);
    return () => observer.disconnect();
  }, [expanded]);

  return (
    <>
      <p
        ref={textRef}
        className={cn(
          "max-w-[65ch] wrap-anywhere whitespace-pre-line",
          !expanded && "line-clamp-6",
        )}
        // Otherwise the Tab key would move through links that can't be seen.
        onFocus={(event) => {
          if (event.target.matches(":focus-visible")) setExpanded(true);
        }}
      >
        {children}
      </p>
      {!fits && (
        <Button
          type="button"
          variant="link"
          className="mt-2 h-7 rounded-md px-0"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show less" : "Show more"}
        </Button>
      )}
    </>
  );
}
