import Link from "next/link";
import { Suspense } from "react";

import { SettingsButton } from "@/components/widget/settings-button";
import { getFilter, getLayout, getPaging } from "@/lib/advanced-config";

import { Logo } from "./logo";
import { CurrentNavLinks, NavLinks } from "./nav-links";
import { TagSearch } from "./tag-search";

async function SavedSettings() {
  const [filter, layout, paging] = await Promise.all([
    getFilter(),
    getLayout(),
    getPaging(),
  ]);
  return <SettingsButton saved={{ ...filter, layout, paging }} />;
}

/** Shown on every page by the root layout. Each page has its own `h1`. */
export function Header() {
  return (
    <header className="mx-auto grid max-w-[90rem] grid-cols-[auto_1fr_auto] items-center gap-x-4 px-6 py-5 max-md:relative max-md:gap-x-2 max-md:py-2.5 md:grid-cols-[auto_minmax(0,1fr)_auto] xl:grid-cols-[minmax(19rem,1fr)_minmax(0,35rem)_minmax(19rem,1fr)]">
      <Link
        href="/"
        className="flex items-center gap-2 justify-self-start rounded-lg text-lg font-bold"
      >
        <Logo className="size-7" />
        <span className="max-[22rem]:sr-only">Emaki</span>
      </Link>
      {/* Phones and small tablets: an icon after the links. The search box covers the whole header while in use. */}
      <div className="max-md:order-last md:mx-auto md:w-full md:max-w-[35rem]">
        <TagSearch />
      </div>
      <div className="justify-self-end">
        <Suspense fallback={<NavLinks />}>
          <CurrentNavLinks />
        </Suspense>
      </div>
      {/* Fixed to the corner of the screen. Here and not at the end of the page, so the Tab key reaches it before the feed. */}
      <Suspense>
        <SavedSettings />
      </Suspense>
    </header>
  );
}
