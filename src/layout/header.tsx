import Link from "next/link";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/form/input-group";
import { Bookmark, Search } from "@/components/icons";
import { ThemeSwitcher } from "@/components/widget/theme-switcher";

/** Shown on every page by the root layout. Each page has its own `h1`. */
export function Header() {
  return (
    <header className="mx-auto grid max-w-[90rem] grid-cols-2 items-center gap-x-4 gap-y-3 px-6 py-5 sm:grid-cols-[minmax(10.5rem,1fr)_minmax(0,40rem)_minmax(10.5rem,1fr)]">
      <Link
        href="/"
        className="flex items-center gap-2 justify-self-start rounded-lg text-lg font-bold"
      >
        <span aria-hidden className="size-7 rounded-lg bg-primary" />
        Emaki
      </Link>
      {/* Phones: the search box takes its own row under the logo and the buttons. */}
      <div role="search" className="max-sm:order-last max-sm:col-span-2">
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
      <div className="flex items-center gap-2 justify-self-end">
        <ThemeSwitcher />
        <Link
          href="/boards"
          className="flex h-11 items-center gap-2 rounded-full border border-border bg-card px-4.5 font-medium hover:bg-accent active:opacity-70"
        >
          <Bookmark animated={false} className="size-4" />
          Boards
        </Link>
      </div>
    </header>
  );
}
