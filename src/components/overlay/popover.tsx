import * as PopoverPrimitive from "@radix-ui/react-popover";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Small panel next to the button that opens it. It closes on `Esc` or a click outside.
 * Not for warnings: people can close it by accident.
 *
 * `<Popover>
 *   <PopoverTrigger asChild><Button type="button">Date</Button></PopoverTrigger>
 *   <PopoverContent aria-label="Choose a date">…</PopoverContent>
 * </Popover>`
 */
export function Popover(props: ComponentProps<typeof PopoverPrimitive.Root>) {
  return <PopoverPrimitive.Root {...props} />;
}

export function PopoverTrigger(
  props: ComponentProps<typeof PopoverPrimitive.Trigger>,
) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

/** What the popover opens next to, when that is not a button that opens it. */
export function PopoverAnchor(
  props: ComponentProps<typeof PopoverPrimitive.Anchor>,
) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

/** As wide as its content. Needs an `aria-label` or `aria-labelledby`. */
export function PopoverContent({
  className,
  sideOffset = 6,
  collisionPadding = 8,
  children,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        data-slot="popover-content"
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(
          "z-50 max-h-(--radix-popover-content-available-height) max-w-(--radix-popover-content-available-width) overflow-y-auto rounded-2xl border bg-popover p-4 text-popover-foreground shadow-lg outline-none",
          // Grows out of the trigger. Transitions, not keyframes, so reopening while it closes continues from the current size.
          "origin-(--radix-popover-content-transform-origin) transition-[opacity,scale] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
          "starting:opacity-0 motion-safe:starting:scale-95",
          "data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0 data-[state=closed]:duration-150 motion-safe:data-[state=closed]:scale-95",
          // Radix removes the popover at once unless a keyframe animation runs. Same time as the closing transition.
          "data-[state=closed]:animate-[hold_150ms]",
          className,
        )}
        {...props}
      >
        {children}
        {/* Not visible. Without an arrow, Radix loses track of the trigger when the screen edge pushes the popover sideways. */}
        <PopoverPrimitive.Arrow width={0} height={0} />
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Portal>
  );
}
