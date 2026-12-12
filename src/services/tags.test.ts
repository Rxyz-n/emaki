import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getTrendingTags } from "./tags";

// cacheLife only works inside the Next.js runtime.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();

function requestedUrl(call: number) {
  return new URL(String(fetchMock.mock.calls[call][0]));
}

beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("getTrendingTags", () => {
  it("keeps only series and characters, in order of popularity", async () => {
    fetchMock
      .mockResolvedValueOnce(
        Response.json([
          ["hatsune_miku", 900],
          ["sex", 800],
          ["some_artist", 700],
          ["touhou", 600],
          ["animated", 500],
          ["unknown_tag", 400],
        ]),
      )
      .mockResolvedValueOnce(
        Response.json([
          { name: "animated", category: 5 },
          { name: "sex", category: 0 },
          { name: "some_artist", category: 1 },
          { name: "touhou", category: 3 },
          { name: "hatsune_miku", category: 4 },
        ]),
      );

    expect(await getTrendingTags()).toEqual([
      { name: "hatsune_miku", category: "character" },
      { name: "touhou", category: "copyright" },
    ]);
    expect(requestedUrl(1).searchParams.get("search[name_comma]")).toBe(
      "hatsune_miku,sex,some_artist,touhou,animated,unknown_tag",
    );
  });

  it("returns at most 20 tags", async () => {
    const names = Array.from({ length: 30 }, (_, index) => `series_${index}`);
    fetchMock
      .mockResolvedValueOnce(Response.json(names.map((name) => [name, 1])))
      .mockResolvedValueOnce(
        Response.json(names.map((name) => ({ name, category: 3 }))),
      );

    const tags = await getTrendingTags();
    expect(tags.map((tag) => tag.name)).toEqual(names.slice(0, 20));
  });

  it("asks for the last full day in New York", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-12T03:00:00Z") });
    fetchMock.mockImplementation(async () => Response.json([]));
    await getTrendingTags();
    expect(requestedUrl(0).searchParams.get("date")).toBe("2026-12-10");
  });
});
