import { cn } from "@/lib/utils";

/** Placeholder block. Put `role="status"` on the wrapper, not here. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-pulse rounded-md bg-accent motion-reduce:animate-none",
        className,
      )}
    />
  );
}
