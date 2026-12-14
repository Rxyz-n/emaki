"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { ChevronDown, ChevronUp } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Cuts its content after two and a half rows of chips, with a button that shows the rest. No button if everything fits. */
export function CollapsedChips({ children }: { children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const [fits, setFits] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const content = contentRef.current;
    // The expanded box has no height limit to compare with.
    if (!box || !content || expanded) return;
    const observer = new ResizeObserver(() => {
      // Next.js hides this page after people leave it. Without its button it would be shorter when they return.
      if (!content.offsetHeight) return;
      setFits(content.offsetHeight <= box.offsetHeight);
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, [expanded]);

  const label = expanded ? "Show less" : "Show more";
  const Icon = expanded ? ChevronUp : ChevronDown;
  return (
    <>
      <div
        ref={boxRef}
        className={cn(
          !expanded && "max-h-24",
          !expanded && !fits && "overflow-y-clip mask-b-from-85%",
        )}
        // Otherwise the Tab key would move through tags that can't be seen.
        onFocus={(event) => {
          if (event.target.matches(":focus-visible")) setExpanded(true);
        }}
      >
        <div ref={contentRef} className="flex flex-wrap items-center gap-2">
          {children}
        </div>
      </div>
      {!fits && (
        <Button
          type="button"
          variant="ghost"
          tone="secondary"
          size="icon-sm"
          className="mx-auto mt-2 flex text-muted-foreground"
          aria-label={label}
          title={label}
          onClick={() => setExpanded(!expanded)}
        >
          <Icon />
        </Button>
      )}
    </>
  );
}
