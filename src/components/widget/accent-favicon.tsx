"use client";

import { useEffect } from "react";

/** Gives the favicon in the tab the colors of the logo, which CSS cannot do. The file itself stays pink, for search results. */
export function AccentFavicon() {
  useEffect(() => {
    const root = document.documentElement;
    let svg = "";

    async function recolor() {
      // A background tab gets a second <link> when it is first shown: React looks
      // for the old `href`, which is gone. The browser uses the last one.
      const links =
        document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]');
      if (!links.length) return;
      svg ||= await (await fetch(links[0].href)).text();

      const style = getComputedStyle(root);
      // The pink hair and the dark lines of icon.svg.
      const colored = svg
        .replaceAll("#FF8AB5", style.getPropertyValue("--logo"))
        .replaceAll("#270B16", style.getPropertyValue("--logo-line"));
      for (const link of links) {
        link.href = `data:image/svg+xml,${encodeURIComponent(colored)}`;
      }
    }

    recolor();
    const observer = new MutationObserver(recolor);
    observer.observe(root, { attributeFilter: ["data-accent"] });
    // Next.js puts in a new <link> on every page change.
    observer.observe(document.head, { childList: true });
    return () => observer.disconnect();
  }, []);

  return null;
}
