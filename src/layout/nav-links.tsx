"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { label: "Posts", href: "/posts" },
  { label: "Tags", href: "/tags" },
  { label: "Artists", href: "/artists" },
];

/** Without `pathname` no link is marked as the current page, for the Suspense fallback. */
export function NavLinks({ pathname }: { pathname?: string }) {
  return (
    <nav aria-label="Main" className="flex">
      {links.map(({ label, href }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className="flex h-8 items-center rounded-md px-3 font-medium text-muted-foreground transition-[color,opacity] duration-150 ease-[ease] hover:text-foreground active:opacity-70 aria-[current=page]:text-foreground max-sm:h-11 max-sm:px-1.5 max-[22rem]:px-1"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** Needs Suspense: the path of a page such as `/tags/[tag]` is not known when it is prerendered. */
export function CurrentNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}
