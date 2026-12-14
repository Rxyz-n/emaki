"use client";

import { useLayoutEffect, useState, useTransition } from "react";

import { saveOptions } from "@/app/(home)/actions";
import { Settings } from "@/components/icons";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/overlay/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { AccentPicker } from "@/components/widget/accent-picker";
import { SegmentedControl } from "@/components/widget/segmented-control";
import { ThemeSwitcher } from "@/components/widget/theme-switcher";
import type { FeedLayout, FeedPaging, PostFilter } from "@/lib/advanced-config";
import { applySavedTheme } from "@/lib/theme";
import { pageHref } from "@/lib/utils";

type Options = PostFilter & { layout: FeedLayout; paging: FeedPaging };

function isSame(a: Options, b: Options) {
  return (
    a.rating === b.rating &&
    a.type === b.type &&
    a.layout === b.layout &&
    a.paging === b.paging
  );
}

/** Its choices are a draft until Apply. The dialog unmounts it on close, which drops the draft. */
function OptionsForm({
  saved,
  onSave,
}: {
  saved: Options;
  onSave: (options: Options) => void;
}) {
  const [draft, setDraft] = useState(saved);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSave(draft);
      }}
      className="flex flex-col gap-3"
    >
      <SegmentedControl
        label="Rating"
        defaultValue={saved.rating}
        onValueChange={(rating) => setDraft({ ...draft, rating })}
        options={[
          { value: "all", label: "All" },
          { value: "safe", label: "Safe" },
          { value: "nsfw", label: "NSFW" },
        ]}
      />
      <SegmentedControl
        label="Type"
        defaultValue={saved.type}
        onValueChange={(type) => setDraft({ ...draft, type })}
        options={[
          { value: "all", label: "All" },
          { value: "image", label: "Image" },
          { value: "video", label: "Video" },
        ]}
      />
      <Separator />
      <SegmentedControl
        label="Layout"
        defaultValue={saved.layout}
        onValueChange={(layout) => setDraft({ ...draft, layout })}
        options={[
          { value: "masonry", label: "Masonry" },
          { value: "grid", label: "Grid" },
        ]}
      />
      <SegmentedControl
        label="Paging"
        defaultValue={saved.paging}
        onValueChange={(paging) => setDraft({ ...draft, paging })}
        options={[
          { value: "infinite", label: "Infinite" },
          { value: "pages", label: "Pages" },
        ]}
      />
      <DialogFooter className="pt-2">
        {/* Not "Cancel": the color and the theme have already changed. */}
        <DialogClose asChild>
          <Button type="button" variant="outline" tone="secondary">
            Close
          </Button>
        </DialogClose>
        <Button
          type="submit"
          disabled={isSame(draft, saved)}
          className="min-w-24"
        >
          Apply
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Next.js keeps earlier pages in the document, hidden, and they can have a feed too. */
function visibleFeed() {
  return [...document.querySelectorAll("#feed")].find((feed) =>
    feed.checkVisibility(),
  );
}

/** Button in the corner of every page. The color and the theme change at once, everything else on Apply. */
export function SettingsButton({ saved }: { saved: Options }) {
  const [open, setOpen] = useState(false);
  // Not the `startTransition` of React itself: only this one shows the error page if saving fails.
  const [, startTransition] = useTransition();
  // In development, Strict Mode puts back the class that `themeScript` removed.
  useLayoutEffect(applySavedTheme, []);

  const save = (options: Options) => {
    setOpen(false);
    if (isSame(options, saved)) return;
    // Another layout shows the same posts. Any other change is a new list, so it starts at page 1.
    const samePosts = isSame({ ...options, layout: saved.layout }, saved);
    const feed = samePosts ? undefined : visibleFeed();
    let href: string | undefined;
    if (feed) {
      // The redirect only scrolls if the URL changes.
      feed.scrollIntoView();
      const url = new URL(location.href);
      url.searchParams.delete("page");
      href = pageHref(url.pathname + url.search, 1);
    }
    startTransition(() => saveOptions(options, href));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          tone="secondary"
          size="icon"
          aria-label="Settings"
          title="Settings"
          // The name keeps it above a fading page (see page-fade.tsx). Not while the dialog is open: it would be above that too when the theme changes.
          className="fixed bottom-3 left-3 z-20 bg-card shadow-lg data-[state=closed]:[view-transition-name:settings]"
        >
          <Settings animated={false} />
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        // Radix would focus the first color, not the selected one.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          (event.currentTarget as HTMLElement)
            .querySelector<HTMLElement>(":checked")
            ?.focus({ preventScroll: true });
        }}
      >
        <DialogTitle>Settings</DialogTitle>
        <div className="flex flex-col gap-3">
          <AccentPicker />
          <div className="flex items-center gap-3">
            <span className="min-w-14 text-muted-foreground">Theme</span>
            <ThemeSwitcher />
          </div>
          <Separator />
          <OptionsForm
            // Starts over if a slow save finishes after the dialog was opened again.
            key={Object.values(saved).join()}
            saved={saved}
            onSave={save}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
