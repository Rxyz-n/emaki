"use client";

import { useRef, type ReactNode } from "react";

import { ScrollArea, ScrollButtons } from "@/components/ui/scroll-area";

/** The client part of `Ranking`: the scroll buttons and the row share a ref. */
export function RankingRow({
  title,
  action,
  children,
}: {
  title: ReactNode;
  action: ReactNode;
  children: ReactNode;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="mr-auto">{title}</div>
        <ScrollButtons viewportRef={viewportRef} />
        {action}
      </div>
      {/* Cards scroll to the edge of the section, and the padding leaves room for focus outlines. */}
      <ScrollArea
        orientation="horizontal"
        dragToScroll
        viewportRef={viewportRef}
        className="-mx-5 -mt-1 -mb-4 *:data-[slot=scroll-area-viewport]:scroll-fade-x"
        scrollbarClassName="px-5"
      >
        {children}
      </ScrollArea>
    </>
  );
}
