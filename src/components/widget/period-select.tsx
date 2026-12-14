"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useOptimistic, useState } from "react";

import { Check, ChevronDown } from "@/components/icons";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/overlay/popover";
import { Button } from "@/components/ui/button";

/** Like `SegmentedLinks`, but as a small menu, only on phones. In a flex row the button shrinks to the space left. */
export function PeriodSelect({
  label,
  links,
}: {
  label: string;
  links: { label: string; href: string; active: boolean }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Shows the new choice at once, not when its page has loaded.
  const [selected, setSelected] = useOptimistic(
    links.find((link) => link.active)?.label,
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          tone="secondary"
          title={label}
          aria-label={`${label}: ${selected}`}
          className="h-12 max-w-24 min-w-0 flex-1 gap-0.5 bg-accent pr-1.5 pl-2.5 sm:hidden dark:bg-muted"
        >
          <span className="truncate">{selected}</span>
          <ChevronDown animated={false} className="text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" aria-label={label} className="w-32 p-1.5">
        {links.map((link) => (
          <Link
            key={link.label}
            href={link.href}
            prefetch={false}
            aria-current={link.label === selected ? "page" : undefined}
            onNavigate={(event) => {
              event.preventDefault();
              setOpen(false);
              startTransition(() => {
                setSelected(link.label);
                router.push(link.href);
              });
            }}
            className="flex h-10 items-center justify-between rounded-[0.625rem] px-2.5 font-medium text-muted-foreground hover:bg-accent active:bg-accent/70 aria-[current=page]:text-primary-text"
          >
            {link.label}
            {link.label === selected && (
              <Check animated={false} className="size-4" />
            )}
          </Link>
        ))}
      </PopoverContent>
    </Popover>
  );
}
