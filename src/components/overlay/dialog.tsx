"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Window in the middle of the screen for one short task. The page behind it is dimmed and can't be used.
 * It closes on `Esc`, a click outside, or any `DialogClose`. Always give it a visible button that closes it.
 * Wrap links in `DialogClose` too, or the dialog is still open after going Back.
 *
 * `<Dialog>
 *   <DialogTrigger asChild><Button type="button">Rename</Button></DialogTrigger>
 *   <DialogContent>
 *     <DialogHeader>
 *       <DialogTitle>Rename Board</DialogTitle>
 *       <DialogDescription>Only you can see this name.</DialogDescription>
 *     </DialogHeader>
 *     …
 *     <DialogFooter>
 *       <DialogClose asChild><Button type="button" variant="outline" tone="secondary">Cancel</Button></DialogClose>
 *       <Button>Rename</Button>
 *     </DialogFooter>
 *   </DialogContent>
 * </Dialog>`
 */
export function Dialog(props: ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root {...props} />;
}

export function DialogTrigger(
  props: ComponentProps<typeof DialogPrimitive.Trigger>,
) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

export function DialogClose(
  props: ComponentProps<typeof DialogPrimitive.Close>,
) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

// The dimmed page and the window fade together, so they read as one.
// Transitions, not keyframes, so reopening while it closes continues from the current look.
const fade = cn(
  "duration-250 ease-[cubic-bezier(0.23,1,0.32,1)] starting:opacity-0",
  // `!`: Radix sets pointer-events inline. Without this, the page can't be clicked until the dialog is gone.
  "data-[state=closed]:pointer-events-none! data-[state=closed]:opacity-0 data-[state=closed]:duration-200",
  // Radix removes both at once unless a keyframe animation runs. Same time as the closing transition.
  "data-[state=closed]:animate-[hold_200ms]",
);

/** Needs a `DialogTitle`. Without a `DialogDescription`, pass `aria-describedby={undefined}`. Scrolls when it is taller than the screen. */
export function DialogContent({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="dialog-overlay"
        className={cn(
          "fixed inset-0 z-50 bg-foreground/40 transition-opacity dark:bg-background/75",
          fade,
        )}
      />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-3rem)] w-[calc(100%-3rem)] max-w-md flex-col gap-5 overflow-y-auto overscroll-contain rounded-[1.25rem] border bg-popover p-5 text-popover-foreground shadow-2xl outline-none",
          // Grows from its own center, not from the trigger: it belongs to the whole page.
          "transition-[opacity,scale] motion-safe:data-[state=closed]:scale-96 motion-safe:starting:scale-96",
          fade,
          className,
        )}
        // Other presses can only happen while it closes. Radix would undo one that opens the dialog again.
        onPointerDownOutside={(event) => {
          const target = event.detail.originalEvent.target as Element;
          if (target.getAttribute("data-slot") !== "dialog-overlay")
            event.preventDefault();
        }}
        {...props}
      />
    </DialogPrimitive.Portal>
  );
}

/** The title and the description. */
export function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-1.5", className)}
      {...props}
    />
  );
}

export function DialogTitle({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-lg font-bold", className)}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-muted-foreground", className)}
      {...props}
    />
  );
}

/** Buttons at the end of the row: first the one that closes the dialog, then the main action. */
export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex justify-end gap-2", className)}
      {...props}
    />
  );
}
