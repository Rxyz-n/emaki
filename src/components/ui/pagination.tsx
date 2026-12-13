import { Slot } from "@radix-ui/react-slot";
import type { ComponentProps } from "react";

import { Ellipsis } from "@/components/icons";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Links to the numbered pages of a list, centered under it.
 *
 * `<Pagination>
 *   <PaginationContent>
 *     <PaginationItem><PaginationLink asChild isActive><Link href="/">1</Link></PaginationLink></PaginationItem>
 *     <PaginationItem><PaginationEllipsis /></PaginationItem>
 *     <PaginationItem><PaginationLink asChild><Link href="/?page=9">9</Link></PaginationLink></PaginationItem>
 *   </PaginationContent>
 * </Pagination>`
 */
export function Pagination({ className, ...props }: ComponentProps<"nav">) {
  return (
    <nav
      data-slot="pagination"
      aria-label="Pagination"
      className={cn("flex justify-center", className)}
      {...props}
    />
  );
}

export function PaginationContent({
  className,
  ...props
}: ComponentProps<"ul">) {
  return (
    <ul
      data-slot="pagination-content"
      // Phones need the tighter gap to fit nine items with four-digit numbers.
      className={cn("flex items-center gap-0.5 sm:gap-1", className)}
      {...props}
    />
  );
}

export function PaginationItem(props: ComponentProps<"li">) {
  return <li data-slot="pagination-item" {...props} />;
}

/** Use `asChild` with a Next.js `Link`. Icon-only links need an `aria-label` and a tooltip. */
export function PaginationLink({
  className,
  isActive = false,
  asChild = false,
  ...props
}: ComponentProps<"a"> & { isActive?: boolean; asChild?: boolean }) {
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-slot="pagination-link"
      aria-current={isActive ? "page" : undefined}
      className={cn(
        buttonVariants({
          variant: isActive ? "outline" : "ghost",
          tone: isActive ? "default" : "secondary",
          size: "icon",
        }),
        // Grows with the number, so 1000 fits too.
        "w-auto min-w-8 px-1 tabular-nums max-sm:h-8 sm:min-w-9 sm:px-2",
        className,
      )}
      {...props}
    />
  );
}

/** Stands for the pages that are left out. Screen readers skip it. */
export function PaginationEllipsis({
  className,
  ...props
}: ComponentProps<"span">) {
  return (
    <span
      data-slot="pagination-ellipsis"
      aria-hidden
      className={cn(
        "flex size-8 items-center justify-center text-muted-foreground sm:size-9 [&>svg]:size-4",
        className,
      )}
      {...props}
    >
      <Ellipsis animated={false} />
    </span>
  );
}
