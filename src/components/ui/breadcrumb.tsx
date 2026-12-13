import { Slot } from "@radix-ui/react-slot";
import type { ComponentProps } from "react";

import { ChevronRight } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * Shows where the page sits and links to the levels above it. For the page body, not the header.
 * Always one line: names that are too long end in "…", except the first one.
 *
 * `<Breadcrumb>
 *   <BreadcrumbList>
 *     <BreadcrumbItem><BreadcrumbLink asChild><Link href="/">Home</Link></BreadcrumbLink></BreadcrumbItem>
 *     <BreadcrumbSeparator />
 *     <BreadcrumbItem><BreadcrumbPage>Settings</BreadcrumbPage></BreadcrumbItem>
 *   </BreadcrumbList>
 * </Breadcrumb>`
 */
export function Breadcrumb({ className, ...props }: ComponentProps<"nav">) {
  return (
    <nav
      data-slot="breadcrumb"
      aria-label="Breadcrumb"
      // Lets it shrink inside a flex container.
      className={cn("min-w-0", className)}
      {...props}
    />
  );
}

export function BreadcrumbList({ className, ...props }: ComponentProps<"ol">) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn(
        "flex items-center gap-1.5 text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function BreadcrumbItem({ className, ...props }: ComponentProps<"li">) {
  return (
    <li
      data-slot="breadcrumb-item"
      className={cn("inline-flex min-w-0 first:shrink-0", className)}
      {...props}
    />
  );
}

/** A level above the current page. Use `asChild` with a Next.js `Link`. */
export function BreadcrumbLink({
  className,
  asChild = false,
  ...props
}: ComponentProps<"a"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "a";
  return (
    <Comp
      data-slot="breadcrumb-link"
      className={cn(
        // The padding makes a larger click target, and the margin cancels it so the text stays in line.
        "-m-1 truncate rounded-md p-1 transition-[color,opacity] duration-150 ease-[ease] hover:text-foreground active:opacity-70",
        className,
      )}
      {...props}
    />
  );
}

/** The current page. Not a link. */
export function BreadcrumbPage({
  className,
  ...props
}: ComponentProps<"span">) {
  return (
    <span
      data-slot="breadcrumb-page"
      aria-current="page"
      className={cn("truncate text-foreground", className)}
      {...props}
    />
  );
}

/** Goes between two items. Screen readers skip it. */
export function BreadcrumbSeparator({
  className,
  children,
  ...props
}: ComponentProps<"li">) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden
      className={cn("shrink-0 [&>svg]:size-3.5", className)}
      {...props}
    >
      {children ?? <ChevronRight animated={false} />}
    </li>
  );
}
