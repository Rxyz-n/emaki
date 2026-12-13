import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Thin line between groups of content. Try spacing first, and add a line only when spacing is not enough.
 * It fills its container; use margins to inset it: `className="mx-4"`.
 * For a shorter vertical line: `className="h-4 self-center"`.
 * Screen readers skip it. Pass `decorative={false}` when nothing else, such as a heading, marks the new group.
 */
export function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  ...props
}: ComponentProps<"div"> & {
  orientation?: "horizontal" | "vertical";
  decorative?: boolean;
}) {
  return (
    <div
      data-slot="separator"
      role={decorative ? "none" : "separator"}
      aria-orientation={decorative ? undefined : orientation}
      className={cn(
        // Not `w-full` or `h-full`: margins would make it overflow, and `h-full` is 0 when the parent has no height.
        "shrink-0 self-stretch bg-border",
        orientation === "horizontal" ? "h-px" : "w-px",
        className,
      )}
      {...props}
    />
  );
}
