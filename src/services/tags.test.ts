import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  getPostCount,
  getPostCounts,
  getRelatedTags,
  getTagDescription,
  getTagSuggestions,
  getTopTags,
  getTrendingTags,
} from "./tags";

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
          { name: "animated", category: 5, post_count: 5 },
          { name: "sex", category: 0, post_count: 4 },
          { name: "some_artist", category: 1, post_count: 3 },
          { name: "touhou", category: 3, post_count: 2 },
          { name: "hatsune_miku", category: 4, post_count: 1 },
        ]),
      );

    expect(await getTrendingTags()).toEqual([
      { name: "hatsune_miku", category: "character", postCount: 1 },
      { name: "touhou", category: "copyright", postCount: 2 },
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
    fetchMock
      .mockResolvedValueOnce(Response.json([["touhou", 600]]))
      .mockResolvedValueOnce(
        Response.json([{ name: "touhou", category: 3, post_count: 2 }]),
      );
    await getTrendingTags();
    expect(requestedUrl(0).searchParams.get("date")).toBe("2026-12-10");
  });

  // Otherwise the empty list is cached, and the row stays blank for an hour.
  it("fails when Danbooru sends no searches", async () => {
    fetchMock.mockImplementation(async () => Response.json([]));
    await expect(getTrendingTags()).rejects.toThrow("no tags");
  });
});

describe("getPostCount", () => {
  it("returns how many posts have the tag", async () => {
    fetchMock.mockResolvedValue(Response.json([{ post_count: 151125 }]));
    expect(await getPostCount("fate/grand_order")).toBe(151125);
    expect(requestedUrl(0).searchParams.get("search[name]")).toBe(
      "fate/grand_order",
    );
  });

  it("is null for a tag that does not exist", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    expect(await getPostCount("no_such_tag")).toBeNull();
  });

  it("is 0 for an old name of a tag", async () => {
    fetchMock.mockResolvedValue(Response.json([{ post_count: 0 }]));
    expect(await getPostCount("sgr_jj")).toBe(0);
  });

  it("asks in lower case, the only one that Danbooru finds here", async () => {
    fetchMock.mockResolvedValue(Response.json([{ post_count: 151153 }]));
    await getPostCount("Hatsune_Miku");
    expect(requestedUrl(0).searchParams.get("search[name]")).toBe(
      "hatsune_miku",
    );
  });
});

describe("getPostCounts", () => {
  it("asks for all tags at once", async () => {
    fetchMock.mockResolvedValue(
      Response.json([{ name: "torii", post_count: 17271 }]),
    );
    expect(await getPostCounts(["torii", "no_such_tag"])).toEqual([
      { name: "torii", postCount: 17271 },
    ]);
    const { searchParams } = requestedUrl(0);
    expect(searchParams.get("search[name_comma]")).toBe("torii,no_such_tag");
    // Danbooru returns only 20 tags otherwise.
    expect(searchParams.get("limit")).toBe("2");
  });
});

describe("getTopTags", () => {
  it("asks for the 300 tags of a category with the most posts", async () => {
    fetchMock.mockResolvedValue(
      Response.json([{ name: "original", post_count: 1646965 }]),
    );
    expect(await getTopTags("copyright", "safe")).toEqual([
      { name: "original", postCount: 1646965 },
    ]);
    const { pathname, searchParams } = requestedUrl(0);
    expect(pathname).toBe("/tags.json");
    expect(searchParams.get("search[category]")).toBe("3");
    expect(searchParams.get("search[order]")).toBe("count");
    expect(searchParams.get("limit")).toBe("300");
  });

  it.each([
    ["safe", "rating:g"],
    ["nsfw", "rating:q,e"],
  ] as const)(
    "takes general tags from %s posts, sorted by their number of posts",
    async (rating, query) => {
      fetchMock.mockResolvedValue(
        Response.json({
          related_tags: [
            { tag: { name: "smile", post_count: 4373169 } },
            { tag: { name: "looking_at_viewer", post_count: 5179391 } },
          ],
        }),
      );
      expect(await getTopTags("general", rating)).toEqual([
        { name: "looking_at_viewer", postCount: 5179391 },
        { name: "smile", postCount: 4373169 },
      ]);
      expect(fetchMock).toHaveBeenCalledOnce();
      const { pathname, searchParams } = requestedUrl(0);
      expect(pathname).toBe("/related_tag.json");
      expect(searchParams.get("query")).toBe(query);
      expect(searchParams.get("category")).toBe("General");
      expect(searchParams.get("limit")).toBe("300");
    },
  );

  it("takes general tags of every rating like the other categories", async () => {
    fetchMock.mockResolvedValue(
      Response.json([{ name: "1girl", post_count: 8796957 }]),
    );
    await getTopTags("general", "all");
    const { pathname, searchParams } = requestedUrl(0);
    expect(pathname).toBe("/tags.json");
    expect(searchParams.get("search[category]")).toBe("0");
  });

  it("asks for character tags on the Character tab", async () => {
    fetchMock.mockResolvedValue(
      Response.json([{ name: "hatsune_miku", post_count: 151180 }]),
    );
    expect(await getTopTags("character", "nsfw")).toEqual([
      { name: "hatsune_miku", postCount: 151180 },
    ]);
    const { pathname, searchParams } = requestedUrl(0);
    expect(pathname).toBe("/tags.json");
    expect(searchParams.get("search[category]")).toBe("4");
  });

  // The page then shows the error screen with "Try again", not an empty list.
  it.each(["copyright", "general"] as const)(
    "fails when Danbooru can't send the %s tags",
    async (category) => {
      fetchMock.mockResolvedValue(new Response("", { status: 500 }));
      await expect(getTopTags(category, "safe")).rejects.toThrow("500");
    },
  );

  // Otherwise the empty list is cached, and the page stays blank for a day.
  it.each([
    ["copyright", []],
    ["general", { related_tags: [] }],
  ] as const)(
    "fails when Danbooru sends no %s tags",
    async (category, body) => {
      fetchMock.mockResolvedValue(Response.json(body));
      await expect(getTopTags(category, "safe")).rejects.toThrow("no tags");
    },
  );
});

describe("getTagDescription", () => {
  it("returns the start of the tag's wiki page as plain text", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        {
          post_count: 151125,
          wiki_page: {
            body: "A game by [[Type-Moon]].\r\n\r\nMore.",
            is_deleted: false,
          },
        },
      ]),
    );
    expect(await getTagDescription("fate/grand_order")).toBe(
      "A game by Type-Moon.",
    );
    const { pathname, searchParams } = requestedUrl(0);
    // The same request as the post count.
    expect(pathname).toBe("/tags.json");
    expect(searchParams.get("search[name]")).toBe("fate/grand_order");
    expect(searchParams.get("only")).toBe(
      "post_count,wiki_page[body,is_deleted]",
    );
  });

  it("is empty without a tag, without a wiki page, or with a deleted one", async () => {
    fetchMock.mockResolvedValueOnce(Response.json([]));
    expect(await getTagDescription("no_such_tag")).toBe("");
    fetchMock.mockResolvedValueOnce(Response.json([{ post_count: 476 }]));
    expect(await getTagDescription("weizhi")).toBe("");
    fetchMock.mockResolvedValueOnce(
      Response.json([
        { post_count: 3, wiki_page: { body: "Artist.", is_deleted: true } },
      ]),
    );
    expect(await getTagDescription("ojipon")).toBe("");
  });
});

describe("getRelatedTags", () => {
  const related = (
    tags: [name: string, category: number, post_count: number][],
  ) =>
    Response.json({
      related_tags: tags.map(([name, category, post_count]) => ({
        tag: { name, category, post_count },
      })),
    });

  it("returns the series and characters, without the tag itself", async () => {
    fetchMock.mockResolvedValue(
      related([
        ["vocaloid", 3, 217161],
        ["hatsune_miku", 4, 151125],
        ["kagamine_rin", 4, 30000],
      ]),
    );
    expect(await getRelatedTags("hatsune_miku")).toEqual([
      { name: "vocaloid", category: "copyright", postCount: 217161 },
      { name: "kagamine_rin", category: "character", postCount: 30000 },
    ]);
    const { searchParams } = requestedUrl(0);
    expect(searchParams.get("query")).toBe("hatsune_miku");
    expect(searchParams.get("category")).toBe("Copyright,Character");
  });

  it("returns at most 30 tags", async () => {
    const names = Array.from({ length: 31 }, (_, index) => `series_${index}`);
    fetchMock.mockResolvedValue(related(names.map((name) => [name, 3, 1])));
    const tags = await getRelatedTags("wlop");
    expect(tags.map((tag) => tag.name)).toEqual(names.slice(0, 30));
  });

  it("is empty for a tag that does not exist", async () => {
    fetchMock.mockResolvedValue(related([]));
    expect(await getRelatedTags("no_such_tag")).toEqual([]);
  });
});

describe("getTagSuggestions", () => {
  it("returns tags of every category, in Danbooru's order", async () => {
    const tag = (name: string, category: number) => ({
      type: "tag-word",
      value: name,
      tag: { name, category, post_count: 5 },
    });
    fetchMock.mockResolvedValue(
      Response.json([
        tag("solo", 0),
        tag("wlop", 1),
        tag("vocaloid", 3),
        tag("hatsune_miku", 4),
        tag("highres", 5),
      ]),
    );
    expect(await getTagSuggestions("blue arch")).toEqual([
      { name: "solo", category: "general", postCount: 5 },
      { name: "wlop", category: "artist", postCount: 5 },
      { name: "vocaloid", category: "copyright", postCount: 5 },
      { name: "hatsune_miku", category: "character", postCount: 5 },
      { name: "highres", category: "meta", postCount: 5 },
    ]);
    expect(requestedUrl(0).searchParams.get("search[query]")).toBe("blue arch");
  });

  it("leaves out search syntax such as rating:explicit", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        { type: "static", label: "explicit", value: "rating:explicit" },
      ]),
    );
    expect(await getTagSuggestions("rating:")).toEqual([]);
  });
});
