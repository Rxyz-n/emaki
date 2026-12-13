"use client";

import { LoadError } from "@/components/widget/load-error";

/** Shown under the header when any page throws. */
export default function RouteError({ retry }: { retry: () => void }) {
  return (
    <main className="px-6">
      <h1 className="sr-only">Error</h1>
      <LoadError message="Something went wrong." onRetry={retry} />
    </main>
  );
}
