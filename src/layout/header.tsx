import Link from "next/link";
import { Suspense } from "react";

import { AccentPicker } from "@/components/widget/accent-picker";
import { ThemeSwitcher } from "@/components/widget/theme-switcher";

import { Logo } from "./logo";
import { CurrentNavLinks, NavLinks } from "./nav-links";
import { TagSearch } from "./tag-search";

/** Shown on every page by the root layout. Each page has its own `h1`. */
export function Header() {
  return (
    <header className="mx-auto grid max-w-[90rem] grid-cols-[auto_1fr] items-center gap-x-4 gap-y-3 px-6 py-5 max-[22rem]:gap-x-2 md:grid-cols-[auto_minmax(0,1fr)_auto] xl:grid-cols-[minmax(19rem,1fr)_minmax(0,35rem)_minmax(19rem,1fr)]">
      <Link
        href="/"
        className="flex items-center gap-2 justify-self-start rounded-lg text-lg font-bold"
      >
        <Logo className="size-7" />
        <span className="max-[25.5rem]:sr-only">Emaki</span>
      </Link>
      {/* Phones and small tablets: the search box takes its own row under the logo, the links and the theme switcher. */}
      <div className="max-md:order-last max-md:col-span-2 md:mx-auto md:w-full md:max-w-[35rem]">
        <TagSearch />
      </div>
      <div className="flex items-center gap-3 justify-self-end max-sm:gap-2 max-[22rem]:gap-1">
        <Suspense fallback={<NavLinks />}>
          <CurrentNavLinks />
        </Suspense>
        <AccentPicker />
        <ThemeSwitcher />
      </div>
    </header>
  );
}
