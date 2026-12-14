"use client";

import { Suspense, ViewTransition, type ReactNode } from "react";

// Not in the HTML from the server: on the first load React would wait for the fonts before it shows the page.
const fade = typeof window === "undefined" ? "none" : "page-fade";

/**
 * Fades the page in and out when people follow a link. The speed is in globals.css.
 * Wrap the whole content of a `page.tsx`, not a layout: a layout stays, so it would never fade.
 */
export function PageFade({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={fade} exit={fade} default="none">
      {children}
    </ViewTransition>
  );
}

/** `Suspense` for the main content of a page: the placeholder fades into the content. */
export function FadeSuspense({
  fallback,
  children,
}: {
  fallback: ReactNode;
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<PageFade>{fallback}</PageFade>}>
      <PageFade>{children}</PageFade>
    </Suspense>
  );
}
