"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button } from "@/components/ui/button";

/** Without `onRetry`, the button loads the server's part of the page again, so Server Components can use it. */
export function LoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const router = useRouter();
  const [retrying, startTransition] = useTransition();
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-8">
      <p className="text-muted-foreground">{message}</p>
      <Button
        type="button"
        variant="outline"
        tone="secondary"
        size="sm"
        disabled={retrying}
        onClick={onRetry ?? (() => startTransition(() => router.refresh()))}
      >
        Try again
      </Button>
    </div>
  );
}
