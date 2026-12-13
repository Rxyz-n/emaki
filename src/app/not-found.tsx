import Link from "next/link";

import notFoundImage from "@/assets/not-found.svg";
import { Button } from "@/components/ui/button";

/**
 * For every wrong URL, and for pages that call `notFound()`.
 * Not the default one of Next.js: its colors follow the system, not the theme of the site.
 */
export default function NotFound() {
  return (
    // Fills the screen between the header and the footer.
    <main className="flex flex-1 flex-col items-center justify-center border-t px-6 py-16 text-center">
      {/* Not next/image: the inside of the drawing takes the text color of this element. */}
      <svg
        aria-hidden
        viewBox={`0 0 ${notFoundImage.width} ${notFoundImage.height}`}
        className="mb-4 w-80 text-white"
      >
        <use href={`${notFoundImage.src}#art`} />
      </svg>
      <h1 className="text-xl font-bold">Page not found</h1>
      <p className="mt-1.5 text-muted-foreground">
        This link doesn’t lead anywhere in Emaki. It may be mistyped.
      </p>
      <Button asChild variant="outline" tone="default" className="mt-5">
        <Link href="/">Back to Home</Link>
      </Button>
    </main>
  );
}
