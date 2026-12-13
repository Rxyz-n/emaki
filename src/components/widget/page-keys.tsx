"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Here the arrow keys already do something else: move the cursor, pick an option, scroll a row.
const usesArrows = "input, [role=dialog], [data-slot=scroll-area]";

/** The left and right arrow keys open the previous and next page. null: there is no such page. */
export function PageKeys({
  previous,
  next,
}: {
  previous: string | null;
  next: string | null;
}) {
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // With a modifier it is a browser shortcut: Alt+Left goes back.
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
        return;
      // Holding the key down would skip through many pages.
      if (event.repeat) return;
      if (event.target instanceof Element && event.target.closest(usesArrows))
        return;
      const href =
        event.key === "ArrowLeft"
          ? previous
          : event.key === "ArrowRight"
            ? next
            : null;
      if (href) router.push(href);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router, previous, next]);

  return null;
}
