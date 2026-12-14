"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";

const links = [
  { label: "Posts", href: "/posts" },
  { label: "Tags", href: "/tags" },
  { label: "Artists", href: "/artists" },
  { label: "Pools", href: "/pools" },
];

/** Without `pathname` no link is marked as the current page, for the Suspense fallback. */
export function NavLinks({ pathname }: { pathname?: string }) {
  return (
    <nav aria-label="Main" className="flex">
      {links.map(({ label, href }) => (
        <Button
          key={href}
          asChild
          variant="ghost"
          tone="secondary"
          size="sm"
          className="text-muted-foreground aria-[current=page]:text-foreground max-sm:h-11 max-sm:px-1.5 max-[22rem]:px-1"
        >
          <Link
            href={href}
            aria-current={pathname === href ? "page" : undefined}
          >
            {label}
          </Link>
        </Button>
      ))}
    </nav>
  );
}

/** Needs Suspense: the path of a page such as `/tags/[tag]` is not known when it is prerendered. */
export function CurrentNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}
