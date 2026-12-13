import Link from "next/link";

import { Button } from "@/components/ui/button";

/** Not the default one of Next.js: its colors follow the system, not the theme of the site. */
export default function PostNotFound() {
  return (
    <main className="px-6 py-24 text-center">
      <h1 className="text-lg font-bold">Post not found</h1>
      <p className="mt-1.5 text-muted-foreground">
        It may have been removed from Danbooru.
      </p>
      <Button asChild variant="outline" tone="secondary" className="mt-5">
        <Link href="/">Go to the home page</Link>
      </Button>
    </main>
  );
}
