import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Text field. Needs a `<label>` or an `aria-label`; set `aria-invalid` to show an error. */
export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-full border border-input bg-card px-4 py-1 text-sm transition-[border-color] duration-150 ease-[ease] selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-6.5 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive pointer-coarse:text-base",
        className,
      )}
      {...props}
    />
  );
}
