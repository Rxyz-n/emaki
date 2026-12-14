import { describe, expect, it } from "vitest";

import {
  feedTab,
  homeHref,
  homeLinks,
  parseHomeView,
  periodLinks,
  periods,
  tabs,
} from "./view";

describe("home view", () => {
  it("defaults to Hot and Day", () => {
    expect(parseHomeView({})).toEqual({ tab: "hot", period: "day" });
  });

  it("falls back to the defaults for unknown or repeated values", () => {
    expect(parseHomeView({ tab: "nope", period: ["week", "month"] })).toEqual({
      tab: "hot",
      period: "day",
    });
  });

  it("uses a plain / for the default view", () => {
    expect(homeHref({ tab: "hot", period: "day" })).toBe("/");
  });

  it("links to the same view on /posts", () => {
    const path = "/posts";
    expect(homeHref({ tab: "hot", period: "day", path })).toBe("/posts");
    expect(homeHref({ tab: "top", period: "week", path })).toBe(
      "/posts?tab=top&period=week",
    );
  });

  it("marks the open tab, and each tab keeps the path and period", () => {
    expect(homeLinks({ tab: "new", period: "week", path: "/posts" })).toEqual([
      { label: "Hot", href: "/posts?period=week", active: false },
      { label: "New", href: "/posts?tab=new&period=week", active: true },
      { label: "Top", href: "/posts?tab=top&period=week", active: false },
    ]);
  });

  it("marks the open period, and each period keeps the path and tab", () => {
    expect(periodLinks({ tab: "top", period: "week", path: "/posts" })).toEqual(
      [
        {
          label: "Day",
          href: "/posts?tab=top#feed",
          active: false,
        },
        {
          label: "Week",
          href: "/posts?tab=top&period=week#feed",
          active: true,
        },
        {
          label: "Month",
          href: "/posts?tab=top&period=month#feed",
          active: false,
        },
      ],
    );
  });

  it("has one feed per period on Top only", () => {
    expect(feedTab({ tab: "top", period: "week" })).toBe("top-week");
    expect(feedTab({ tab: "new", period: "week" })).toBe("new");
  });

  it("reads back every view it links to", () => {
    for (const tab of tabs) {
      for (const period of periods) {
        const url = new URL(homeHref({ tab, period }), "http://localhost");
        const params = Object.fromEntries(url.searchParams);
        expect(parseHomeView(params)).toEqual({ tab, period });
      }
    }
  });
});
