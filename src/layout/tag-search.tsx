"use client";

import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type SubmitEvent,
} from "react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/form/input-group";
import { Close, Search } from "@/components/icons";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/overlay/popover";
import { Button } from "@/components/ui/button";
import { cn, maxTagLength, tagHref } from "@/lib/utils";
import type { TagSuggestion } from "@/services/tags";

const tagColors = {
  general: "text-tag-general",
  artist: "text-tag-artist",
  copyright: "text-tag-copyright",
  character: "text-tag-character",
  meta: "text-foreground",
};

const suggestionsQuery = (text: string) =>
  queryOptions({
    queryKey: ["tag-suggestions", text],
    queryFn: async ({ signal }): Promise<TagSuggestion[]> => {
      // Typing on cancels this query, so only a pause in typing sends a request.
      await new Promise((resolve) => setTimeout(resolve, 200));
      signal.throwIfAborted();
      const response = await fetch(
        `/api/tags?${new URLSearchParams({ q: text })}`,
        { signal },
      );
      if (!response.ok)
        throw new Error(`Suggestions request failed: ${response.status}`);
      return response.json();
    },
    staleTime: Infinity,
    retry: false,
  });

/** Search box that suggests tags while typing. Enter opens the highlighted one, at first the best match. */
export function TagSearch() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  // By name, so the highlight stays on the same tag when the list changes.
  const [chosen, setChosen] = useState<string | null>(null);

  const text = value.trim();
  const shown = open && text !== "";
  const {
    data: tags = [],
    isError,
    isPending,
    isPlaceholderData,
  } = useQuery({
    ...suggestionsQuery(text),
    enabled: shown,
    // While loading, keep the last tags only if this is the same word, longer or shorter.
    // Also keep them while the list closes on a tag whose name is not what was typed.
    placeholderData: (previousTags, previousQuery) => {
      const previousText = previousQuery?.queryKey[1] ?? "";
      return !shown ||
        text.startsWith(previousText) ||
        previousText.startsWith(text)
        ? previousTags
        : undefined;
    },
  });

  const chosenIndex = tags.findIndex((tag) => tag.name === chosen);
  const activeIndex = Math.max(chosenIndex, 0);
  const optionId = (index: number) => `${id}-${index}`;

  /** The box keeps showing this tag, whatever page is opened next. */
  const select = (name: string) => {
    setValue(name);
    setChosen(name);
    setOpen(false);
    inputRef.current?.blur();
  };

  const openTag = (name: string, category?: string) => {
    router.push(tagHref(name, category));
    select(name);
  };

  const onSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (!text) return;
    if (shown && chosenIndex !== -1)
      return openTag(tags[chosenIndex].name, tags[chosenIndex].category);
    // Still the tag selected last. The best match for its name can be another tag.
    if (text === chosen) return openTag(text);
    setOpen(true);
    // Enter can come before the suggestions for this text. Typing on cancels the wait.
    const [best] = await queryClient
      .fetchQuery(suggestionsQuery(text))
      .catch(() => []);
    if (best && document.activeElement === inputRef.current)
      openTag(best.name, best.category);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // With the list open, Esc only closes the list, which prevents the default.
    if (
      event.key === "Escape" &&
      !event.defaultPrevented &&
      !event.nativeEvent.isComposing
    )
      return inputRef.current?.blur();
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    // While composing, the arrows pick a word in the input method's own list.
    if (event.nativeEvent.isComposing || !text) return;
    event.preventDefault();
    if (!shown) return setOpen(true);
    if (tags.length === 0) return;
    const step = event.key === "ArrowDown" ? 1 : -1;
    const index = (activeIndex + step + tags.length) % tags.length;
    setChosen(tags[index].name);
    document
      .getElementById(optionId(index))
      ?.scrollIntoView({ block: "nearest" });
  };

  return (
    <Popover open={shown} onOpenChange={setOpen}>
      {/* The button for phones. Not a real one: the Tab key and screen readers reach the box itself. */}
      <label
        htmlFor={id}
        title="Search"
        className="-mr-3 flex size-11 cursor-pointer items-center justify-center text-muted-foreground transition-[color,opacity] duration-150 ease-[ease] hover:text-foreground active:opacity-70 md:hidden"
      >
        <Search animated={false} className="size-5" />
      </label>
      <form
        role="search"
        onSubmit={onSubmit}
        // Phones: covers the header while the box has focus or the list is open.
        className="max-md:absolute max-md:inset-0 max-md:flex max-md:items-center max-md:gap-2 max-md:bg-background max-md:px-6 max-md:transition-opacity max-md:duration-150 max-md:not-focus-within:not-has-aria-expanded:pointer-events-none max-md:not-focus-within:not-has-aria-expanded:opacity-0"
        // Pressing a button keeps the focus in the box. Safari would drop it, and hide the button before the click.
        onMouseDown={(event) => {
          if ((event.target as HTMLElement).closest("button"))
            event.preventDefault();
        }}
      >
        <PopoverAnchor asChild>
          <InputGroup className="h-10">
            <InputGroupInput
              ref={inputRef}
              id={id}
              type="search"
              role="combobox"
              aria-label="Search by tag"
              aria-autocomplete="list"
              aria-expanded={shown}
              aria-controls={shown ? `${id}-list` : undefined}
              aria-activedescendant={
                shown && tags.length > 0 ? optionId(activeIndex) : undefined
              }
              placeholder="Search tags, artists…"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={maxTagLength}
              // The browser's own clear button ignores the theme and the Tab key.
              className="h-full [&::-webkit-search-cancel-button]:hidden"
              value={value}
              // Typing replaces the last tag.
              onFocus={(event) => event.target.select()}
              onChange={(event) => {
                setValue(event.target.value);
                setChosen(null);
                setOpen(true);
              }}
              onKeyDown={onKeyDown}
            />
            <InputGroupAddon>
              <Search animated={false} className="size-4.5" />
            </InputGroupAddon>
            {value && (
              // The button sits 4px inside the box on every side.
              <InputGroupAddon
                align="inline-end"
                className="has-[>button]:mr-[-0.8125rem]"
              >
                <InputGroupButton
                  size="icon-sm"
                  aria-label="Clear search"
                  title="Clear search"
                  onClick={() => {
                    setValue("");
                    setChosen(null);
                    inputRef.current?.focus();
                  }}
                >
                  <Close animated={false} />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
        </PopoverAnchor>
        <Button
          type="button"
          variant="link"
          tone="secondary"
          size="lg"
          className="-mr-2 px-2 md:hidden"
          onClick={(event) => {
            setOpen(false);
            inputRef.current?.blur();
            // From the keyboard, the focus is on this button.
            event.currentTarget.blur();
          }}
        >
          Cancel
        </Button>
      </form>
      <PopoverContent
        role="presentation"
        align="start"
        // Phones: as wide as the header, under the Cancel button too.
        className="w-(--radix-popover-trigger-width) p-1.5 max-md:w-[calc(100vw-3rem)]"
        // The cursor stays in the search box.
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          if (inputRef.current?.form?.contains(event.target as Node))
            event.preventDefault();
        }}
        onMouseDown={(event) => event.preventDefault()}
      >
        <div
          id={`${id}-list`}
          role="listbox"
          aria-label="Tags"
          aria-busy={isPending || isPlaceholderData}
        >
          {tags.map(({ name, category, postCount }, index) => (
            <Link
              key={name}
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              tabIndex={-1}
              href={tagHref(name, category)}
              // The list changes with every letter.
              prefetch={false}
              onNavigate={() => select(name)}
              onPointerMove={() => setChosen(name)}
              className={cn(
                "relative flex h-8 items-center gap-2 rounded-[0.625rem] px-2.5 active:bg-accent/70 aria-selected:bg-accent",
                tagColors[category],
              )}
            >
              <span className="truncate font-medium">#{name}</span>
              {/* Phones: long names need the room. */}
              <span className="ml-auto shrink-0 text-xs text-muted-foreground capitalize max-sm:sr-only">
                {category}
              </span>
              <span className="w-12 shrink-0 text-right text-xs text-muted-foreground tabular-nums max-sm:ml-auto">
                {postCount.toLocaleString("en-US", { notation: "compact" })}
                <span className="sr-only"> posts</span>
              </span>
            </Link>
          ))}
        </div>
        <p role="status" className="px-2.5 py-2 text-xs text-muted-foreground">
          {isError
            ? "Couldn’t load suggestions."
            : isPending
              ? "Searching…"
              : tags.length === 0
                ? "No matching tags."
                : "Suggestions include all ratings"}
        </p>
      </PopoverContent>
    </Popover>
  );
}
