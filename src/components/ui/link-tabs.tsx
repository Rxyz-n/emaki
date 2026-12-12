import Link from "next/link";

type LinkTab = { label: string; href: string; active: boolean };

/** Tabs that live in the URL. `inCard`: smaller, for use on a `card` surface. */
export function LinkTabs({
  label,
  tabs,
  inCard = false,
  scroll,
}: {
  label: string;
  tabs: LinkTab[];
  inCard?: boolean;
  scroll?: boolean;
}) {
  return (
    <nav
      aria-label={label}
      className={`flex gap-1 rounded-full bg-accent p-1 ${inCard ? "dark:bg-background" : "dark:bg-muted"}`}
    >
      {tabs.map((tab) => (
        <Link
          key={tab.label}
          href={tab.href}
          scroll={scroll}
          prefetch
          aria-current={tab.active ? "page" : undefined}
          className={`flex items-center rounded-full font-medium active:opacity-70 ${inCard ? "h-8 px-3" : "h-10 px-5"} ${
            tab.active
              ? "bg-background text-sakura-text shadow-sm dark:bg-accent dark:shadow-none"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
