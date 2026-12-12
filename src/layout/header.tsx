import Link from "next/link";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/form/input-group";
import { Bookmark, Search } from "@/components/icons";

/** Shown on every page by the root layout. Each page has its own `h1`. */
export function Header() {
  return (
    <header className="mx-auto flex max-w-[90rem] flex-wrap items-center gap-x-4 gap-y-3 px-6 pt-5 pb-3">
      <Link
        href="/"
        className="flex items-center gap-2 rounded-lg text-lg font-bold"
      >
        <span aria-hidden className="size-7 rounded-lg bg-primary" />
        Emaki
      </Link>
      {/* Phones: the search box takes its own row under the logo and Boards. */}
      <div
        role="search"
        className="max-w-[40rem] flex-1 max-sm:order-last max-sm:max-w-none max-sm:basis-full"
      >
        <InputGroup className="h-11">
          <InputGroupInput
            type="search"
            aria-label="Search by tag"
            placeholder="Search tags, artists…"
            className="h-full"
          />
          <InputGroupAddon>
            <Search className="size-4.5" />
          </InputGroupAddon>
        </InputGroup>
      </div>
      <Link
        href="/boards"
        className="ml-auto flex h-11 items-center gap-2 rounded-full border border-border bg-card px-4.5 font-medium hover:bg-accent active:opacity-70"
      >
        <Bookmark animated={false} className="size-4" />
        Boards
      </Link>
    </header>
  );
}
