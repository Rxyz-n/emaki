"use client";

import * as ScrollAreaPrimitive from "@radix-ui/react-scroll-area";
import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type DragEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from "react";

import { ChevronLeft, ChevronRight } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Mouse only: touch already scrolls natively, with momentum. */
function useDragToScroll() {
  const [dragging, setDragging] = useState(false);
  // Where the press started, or null when no press started here.
  const start = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  const blockClick = useRef(false);

  return {
    "data-dragging": dragging || undefined,
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      start.current = { x: event.clientX, y: event.clientY, left: 0, top: 0 };
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      // The button can be released outside the viewport before the drag starts.
      if (!(event.buttons & 1)) start.current = null;
      if (!start.current) return;
      const x = event.clientX - start.current.x;
      const y = event.clientY - start.current.y;
      const viewport = event.currentTarget;
      if (!dragging) {
        // A click can move a few pixels.
        if (Math.hypot(x, y) < 5) return;
        // Not on press: capturing then would take the click away from links.
        viewport.setPointerCapture(event.pointerId);
        start.current.left = viewport.scrollLeft;
        start.current.top = viewport.scrollTop;
        blockClick.current = true;
        setDragging(true);
      }
      viewport.scrollTo({
        left: start.current.left - x,
        top: start.current.top - y,
        behavior: "instant",
      });
    },
    onLostPointerCapture: () => {
      start.current = null;
      setDragging(false);
      // The click of this release may still come, so wait for it.
      setTimeout(() => (blockClick.current = false));
    },
    onClickCapture: (event: MouseEvent) => {
      if (!blockClick.current) return;
      event.preventDefault();
      event.stopPropagation();
    },
    // Otherwise the browser drags the link or image instead.
    onDragStart: (event: DragEvent) => event.preventDefault(),
  };
}

/**
 * Native scrolling with the same scroll bar in every browser. It scrolls in one direction.
 * The bar shows on hover and while scrolling.
 * `viewportRef` is the element that scrolls: pass the same ref to `ScrollButtons`.
 * `dragToScroll` also scrolls by dragging the content with the mouse. Links and images can no longer be dragged out.
 * In a container with large corners, pad the bar so it stays clear of them: `scrollbarClassName="px-5"`.
 */
export function ScrollArea({
  className,
  children,
  orientation = "vertical",
  viewportRef,
  scrollbarClassName,
  dragToScroll = false,
  ...props
}: ComponentProps<typeof ScrollAreaPrimitive.Root> & {
  orientation?: "vertical" | "horizontal";
  viewportRef?: RefObject<HTMLDivElement | null>;
  scrollbarClassName?: string;
  dragToScroll?: boolean;
}) {
  const dragProps = useDragToScroll();
  const [scrolling, setScrolling] = useState(false);
  const hideTimer = useRef<number>(undefined);

  const showScrollbar = () => {
    window.clearTimeout(hideTimer.current);
    setScrolling(true);
    hideTimer.current = window.setTimeout(() => setScrolling(false), 600);
  };

  return (
    <ScrollAreaPrimitive.Root
      data-slot="scroll-area"
      // Radix shows the bar on hover or on scroll, not both, so the classes below do it.
      type="always"
      className={cn("relative", className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport
        ref={viewportRef}
        data-slot="scroll-area-viewport"
        data-scrolling={scrolling || undefined}
        onScroll={showScrollbar}
        className={cn(
          "peer size-full rounded-[inherit] focus-visible:-outline-offset-2",
          // Radix uses `display: table`, which grows with long text and breaks `truncate`.
          orientation === "vertical" && "[&>div]:block!",
          dragToScroll &&
            "select-none data-dragging:cursor-grabbing data-dragging:**:cursor-grabbing",
        )}
        {...(dragToScroll && dragProps)}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollAreaPrimitive.Scrollbar
        data-slot="scroll-area-scrollbar"
        orientation={orientation}
        className={cn(
          "group flex touch-none p-0.5 select-none",
          // No pointer events while hidden, so it does not block touches on the content below it.
          "pointer-events-none opacity-0 transition-opacity duration-150",
          "peer-hover:pointer-events-auto peer-hover:opacity-100 hover:pointer-events-auto hover:opacity-100",
          "peer-data-dragging:opacity-100 peer-data-scrolling:pointer-events-auto peer-data-scrolling:opacity-100",
          orientation === "vertical" ? "h-full w-2.5" : "h-2.5 flex-col",
          scrollbarClassName,
        )}
      >
        <ScrollAreaPrimitive.Thumb
          data-slot="scroll-area-thumb"
          className="relative flex-1 rounded-full bg-muted-foreground/70 transition-colors group-hover:bg-muted-foreground"
        />
      </ScrollAreaPrimitive.Scrollbar>
    </ScrollAreaPrimitive.Root>
  );
}

/**
 * Left and right buttons for a horizontal `ScrollArea`. Hidden on touch screens, where people swipe,
 * and when everything already fits.
 */
export function ScrollButtons({
  viewportRef,
}: {
  viewportRef: RefObject<HTMLDivElement | null>;
}) {
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const update = () => {
      const { scrollLeft, scrollWidth, clientWidth } = viewport;
      // 1px: scrollLeft can be fractional when the page is zoomed.
      setAtStart(scrollLeft <= 1);
      setAtEnd(scrollLeft + clientWidth >= scrollWidth - 1);
    };
    // Also runs once on observe, which sets the first state.
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    if (viewport.firstElementChild)
      observer.observe(viewport.firstElementChild);
    viewport.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      viewport.removeEventListener("scroll", update);
    };
  }, [viewportRef]);

  if (atStart && atEnd) return null;

  const scroll = (direction: 1 | -1) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
    viewport.scrollBy({
      // Less than a full page, so people keep their place.
      left: direction * viewport.clientWidth * 0.8,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  // aria-disabled, not disabled: a disabled button loses keyboard focus when the row reaches its end.
  const buttonProps = {
    type: "button",
    tone: "secondary",
    variant: "ghost",
    size: "icon-sm",
    className: "aria-disabled:pointer-events-none aria-disabled:opacity-50",
  } as const;

  return (
    <div className="flex gap-1 pointer-coarse:hidden">
      <Button
        {...buttonProps}
        aria-label="Scroll left"
        title="Scroll left"
        aria-disabled={atStart}
        onClick={() => scroll(-1)}
      >
        <ChevronLeft animated={false} />
      </Button>
      <Button
        {...buttonProps}
        aria-label="Scroll right"
        title="Scroll right"
        aria-disabled={atEnd}
        onClick={() => scroll(1)}
      >
        <ChevronRight animated={false} />
      </Button>
    </div>
  );
}
