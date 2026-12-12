import { describe, expect, it } from "vitest";

import { homeHref, parseHomeView, periods, tabs } from "./view";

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
