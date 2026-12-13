"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Stays in view while the image scrolls, if there is room for a second column.
 * When taller than the window, it stops at its end on the way down and at its start on the way up.
 */
export function StickyDetails({ children }: { children: ReactNode }) {
  const columnRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const column = columnRef.current;
    const details = detailsRef.current;
    if (!column || !details) return;

    const observer = new ResizeObserver(() =>
      column.style.setProperty("--height", `${details.offsetHeight}px`),
    );
    observer.observe(details);

    // Remembers where the details are now, so they scroll on from there when the direction changes or a tag list opens.
    const saveOffset = () => {
      const offset =
        details.getBoundingClientRect().top -
        column.getBoundingClientRect().top;
      column.style.setProperty("--offset", `${offset}px`);
    };
    window.addEventListener("scroll", saveOffset, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", saveOffset);
    };
  }, []);

  return (
    <div
      ref={columnRef}
      className="min-w-0 self-stretch [--edge:calc(100dvh-var(--height,0px)-1.5rem)] min-[60rem]:before:block min-[60rem]:before:h-(--offset,0) min-[60rem]:before:content-['']"
    >
      <div
        ref={detailsRef}
        className="min-[60rem]:sticky min-[60rem]:top-[min(1.5rem,var(--edge))] min-[60rem]:bottom-(--edge)"
      >
        {children}
      </div>
    </div>
  );
}
