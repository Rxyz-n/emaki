import Link from "next/link";

import { ThemeSwitcher } from "@/components/widget/theme-switcher";

import { TagSearch } from "./tag-search";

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
      {/* Phones: the search box takes its own row under the logo and the theme switcher. */}
      <div className="max-sm:order-last max-sm:col-span-2">
        <TagSearch />
      </div>
      <div className="justify-self-end">
        <ThemeSwitcher />
      </div>
    </header>
  );
}
