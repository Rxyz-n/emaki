import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  getDailyRanking,
  getFeedPage,
  getLastPage,
  isFeedPageParam,
  isTag,
  parsePage,
} from "./posts";

// cacheLife only works inside the Next.js runtime.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

const safe = { rating: "safe", type: "all" } as const;

const fetchMock = vi.fn<typeof fetch>();

function apiPost(id: number, fields = {}) {
  return {
    id,
    image_width: 1200,
    image_height: 1600,
    file_url: `https://cdn.donmai.us/original/${id}.png`,
    tag_string_artist: "some_artist",
    tag_string_copyright: "blue_archive",
    file_ext: "png",
    parent_id: null,
    has_visible_children: false,
    media_asset: {
      duration: null,
      variants: [
        { type: "180x180", url: `https://cdn.donmai.us/180x180/${id}.jpg` },
        { type: "360x360", url: `https://cdn.donmai.us/360x360/${id}.jpg` },
        { type: "720x720", url: `https://cdn.donmai.us/720x720/${id}.webp` },
      ],
    },
    ...fields,
  };
}

function requestedParams() {
  return new URL(String(fetchMock.mock.calls[0][0])).searchParams;
}

beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("getFeedPage", () => {
  it("asks for posts by rank on Hot", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    await getFeedPage("hot", null, safe);
    expect(requestedParams().get("tags")).toBe("order:rank rating:g");
    expect(requestedParams().has("page")).toBe(false);
  });

  it("asks for posts after the cursor on New", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    await getFeedPage("new", "b123", safe);
    expect(requestedParams().get("tags")).toBe("rating:g");
    expect(requestedParams().get("page")).toBe("b123");
  });

  it.each([
    ["top-day", "order:score date:2026-12-11 rating:g"],
    ["top-week", "order:score date:2026-12-05..2026-12-11 rating:g"],
    ["top-month", "order:score date:2026-11-12..2026-12-11 rating:g"],
  ] as const)(
    "asks for the best posts of full days on %s",
    async (tab, tags) => {
      vi.useFakeTimers({ now: new Date("2026-12-12T13:00:00Z") });
      fetchMock.mockResolvedValue(Response.json([apiPost(9)]));
      const { nextPage } = await getFeedPage(tab, null, safe);
      expect(requestedParams().get("tags")).toBe(tags);
      expect(nextPage).toBe("2");
    },
  );

  it.each([
    ["all", "all", "order:rank"],
    ["nsfw", "all", "order:rank rating:q,e"],
    ["safe", "image", "order:rank rating:g -filetype:mp4,webm"],
    ["all", "video", "order:rank filetype:mp4,webm"],
  ] as const)(
    "filters by rating %s and type %s",
    async (rating, type, tags) => {
      fetchMock.mockResolvedValue(Response.json([]));
      await getFeedPage("hot", null, { rating, type });
      expect(requestedParams().get("tags")).toBe(tags);
    },
  );

  it.each([
    ["top-all", "fate/grand_order order:score rating:g"],
    ["new", "fate/grand_order rating:g"],
  ] as const)("keeps only posts with the tag on %s", async (tab, tags) => {
    fetchMock.mockResolvedValue(Response.json([]));
    await getFeedPage(tab, null, { ...safe, tag: "fate/grand_order" });
    expect(requestedParams().get("tags")).toBe(tags);
  });

  it("sends a User-Agent, without which Cloudflare answers 403", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    await getFeedPage("new", null, safe);
    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get("user-agent")).toBeTruthy();
  });

  it("keeps only the fields the cards use", async () => {
    fetchMock.mockResolvedValue(Response.json([apiPost(7)]));
    const { posts } = await getFeedPage("new", null, safe);
    expect(posts).toEqual([
      {
        id: 7,
        imageUrl: "https://cdn.donmai.us/720x720/7.webp",
        previewUrl: "https://cdn.donmai.us/180x180/7.jpg",
        width: 1200,
        height: 1600,
        copyright: "blue archive",
        artist: "some_artist",
        isVideo: false,
        duration: null,
        hasRelated: false,
        isTall: false,
      },
    ]);
  });

  it("marks posts with a parent or visible children", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        apiPost(4, { parent_id: 3 }),
        apiPost(3, { has_visible_children: true }),
        // All of its children are deleted.
        apiPost(2, { has_children: true }),
        apiPost(1),
      ]),
    );
    const { posts } = await getFeedPage("new", null, safe);
    expect(posts.map((post) => post.hasRelated)).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });

  describe("with very tall images", () => {
    const { media_asset } = apiPost(1);
    const withVariants = (...types: string[]) => ({
      ...media_asset,
      variants: [
        ...media_asset.variants,
        ...types.map((type) => ({
          type,
          url: `https://cdn.donmai.us/${type}`,
        })),
      ],
    });
    const load = async (fields: object) => {
      fetchMock.mockResolvedValue(
        Response.json([apiPost(1, { image_width: 1000, ...fields })]),
      );
      return (await getFeedPage("new", null, safe)).posts[0];
    };
    const small = "https://cdn.donmai.us/720x720/1.webp";

    it("uses a wider image, because 720x720 limits the height", async () => {
      const post = await load({
        image_height: 2501,
        media_asset: withVariants("sample", "original"),
      });
      expect(post.imageUrl).toBe("https://cdn.donmai.us/sample");
    });

    it("uses the original when it is too small to have a sample", async () => {
      const post = await load({
        image_height: 2501,
        media_asset: withVariants("original"),
      });
      expect(post.imageUrl).toBe("https://cdn.donmai.us/original");
    });

    it("keeps 720x720 up to 2.5 times the width", async () => {
      const post = await load({
        image_height: 2500,
        media_asset: withVariants("sample", "original"),
      });
      expect(post.imageUrl).toBe(small);
    });

    it("marks posts over 3 times as tall as wide", async () => {
      expect((await load({ image_height: 3001 })).isTall).toBe(true);
      expect((await load({ image_height: 3000 })).isTall).toBe(false);
    });

    it("keeps 720x720 when the post moves, because the larger files are not images", async () => {
      const post = await load({
        image_height: 2501,
        file_ext: "mp4",
        media_asset: { ...withVariants("original"), duration: 3 },
      });
      expect(post.imageUrl).toBe(small);
    });
  });

  it("tells videos from animated images", async () => {
    const { media_asset } = apiPost(1);
    const animated = { media_asset: { ...media_asset, duration: 2.5 } };
    fetchMock.mockResolvedValue(
      Response.json([
        apiPost(4, { ...animated, file_ext: "mp4" }),
        apiPost(3, { ...animated, file_ext: "webm" }),
        apiPost(2, { ...animated, file_ext: "gif" }),
        apiPost(1, { ...animated, file_ext: "zip" }),
      ]),
    );
    const { posts } = await getFeedPage("new", null, safe);
    expect(posts.map((post) => post.isVideo)).toEqual([
      true,
      true,
      false,
      false,
    ]);
    expect(posts[0].duration).toBe(2.5);
  });

  it("handles several or missing artists and copyrights", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        apiPost(2, { tag_string_artist: "a b", tag_string_copyright: "x_y z" }),
        apiPost(1, { tag_string_artist: "", tag_string_copyright: "" }),
      ]),
    );
    const { posts } = await getFeedPage("new", null, safe);
    expect(posts.map(({ artist, copyright }) => [artist, copyright])).toEqual([
      ["a, b", "x y"],
      ["Unknown artist", ""],
    ]);
  });

  it("drops hidden posts but still pages past them", async () => {
    const hidden = apiPost(5, { file_url: undefined, media_asset: {} });
    fetchMock.mockResolvedValue(Response.json([apiPost(6), hidden]));
    const { posts, nextPage } = await getFeedPage("new", null, safe);
    expect(posts.map((post) => post.id)).toEqual([6]);
    expect(nextPage).toBe("b5");
  });

  it("pages Hot by number, because order:rank ignores id cursors", async () => {
    fetchMock.mockImplementation(async () => Response.json([apiPost(9)]));
    expect((await getFeedPage("hot", null, safe)).nextPage).toBe("2");
    expect((await getFeedPage("hot", "2", safe)).nextPage).toBe("3");
  });

  it("has no next page after an empty one", async () => {
    fetchMock.mockImplementation(async () => Response.json([]));
    expect((await getFeedPage("hot", "150", safe)).nextPage).toBeNull();
    expect((await getFeedPage("new", "b1", safe)).nextPage).toBeNull();
  });

  it("throws when Danbooru answers with an error", async () => {
    fetchMock.mockResolvedValue(new Response("blocked", { status: 403 }));
    await expect(getFeedPage("hot", null, safe)).rejects.toThrow("403");
  });
});

describe("getDailyRanking", () => {
  beforeEach(() => vi.useFakeTimers());

  it("asks for the 10 best posts of the last full day", async () => {
    vi.setSystemTime("2026-12-12T13:00:00Z");
    fetchMock.mockResolvedValue(Response.json([apiPost(7)]));
    const posts = await getDailyRanking("safe");
    expect(requestedParams().get("tags")).toBe(
      "order:score rating:g date:2026-12-11",
    );
    expect(requestedParams().get("limit")).toBe("10");
    expect(posts.map((post) => post.id)).toEqual([7]);
  });

  it("filters by rating", async () => {
    vi.setSystemTime("2026-12-12T13:00:00Z");
    fetchMock.mockResolvedValue(Response.json([]));
    await getDailyRanking("nsfw");
    expect(requestedParams().get("tags")).toBe(
      "order:score rating:q,e date:2026-12-11",
    );
  });

  it("uses Danbooru's time zone, not UTC", async () => {
    // Still 11 December in New York.
    vi.setSystemTime("2026-12-12T04:59:00Z");
    fetchMock.mockResolvedValue(Response.json([]));
    await getDailyRanking("safe");
    expect(requestedParams().get("tags")).toContain("date:2026-12-10");
  });
});

describe("isFeedPageParam", () => {
  it("accepts page numbers everywhere, and id cursors on New only", () => {
    expect(isFeedPageParam("hot", "2")).toBe(true);
    expect(isFeedPageParam("top-week", "2")).toBe(true);
    expect(isFeedPageParam("top-all", "2")).toBe(true);
    expect(isFeedPageParam("new", "b123")).toBe(true);
    expect(isFeedPageParam("hot", "b123")).toBe(false);
    expect(isFeedPageParam("new", "2")).toBe(true);
    expect(isFeedPageParam("hot", "1000")).toBe(true);
    for (const page of ["", "0", "-1", "1001", "b", "2&tags=x"]) {
      expect(isFeedPageParam("hot", page)).toBe(false);
      expect(isFeedPageParam("new", page)).toBe(false);
    }
  });
});

describe("parsePage", () => {
  it("reads the page number", () => {
    expect(parsePage("pages", "3")).toBe(3);
    expect(parsePage("pages", "1000")).toBe(1000);
  });

  it("falls back to page 1", () => {
    for (const page of [undefined, "", "0", "1001", "b123", "x", ["2", "3"]])
      expect(parsePage("pages", page)).toBe(1);
  });

  it("ignores the page in infinite scroll", () => {
    expect(parsePage("infinite", "3")).toBeUndefined();
  });
});

describe("getLastPage", () => {
  const lastPage = (posts: number | null) => {
    fetchMock.mockResolvedValue(Response.json({ counts: { posts } }));
    return getLastPage("hot", { rating: "nsfw", type: "video", tag: "miku" });
  };

  it("counts the posts that the feed shows", async () => {
    await lastPage(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("/counts/posts.json");
    expect(requestedParams().get("tags")).toBe(
      "miku order:rank rating:q,e filetype:mp4,webm",
    );
  });

  it.each([
    [0, 1],
    [40, 1],
    [41, 2],
    [6240, 156],
  ])("puts %i posts on %i pages", async (posts, pages) => {
    expect(await lastPage(posts)).toBe(pages);
  });

  it("stops at page 1000, where Danbooru stops", async () => {
    expect(await lastPage(4_726_914)).toBe(1000);
  });

  it("assumes every page exists when there are too many posts to count", async () => {
    expect(await lastPage(null)).toBe(1000);
  });
});

describe("isTag", () => {
  it("accepts real tags with punctuation", () => {
    for (const tag of ["re:zero", "fate/grand_order", "saber_(fate)", ":d"])
      expect(isTag(tag)).toBe(true);
  });

  it("rejects more than one search term, which could undo the rating", () => {
    for (const tag of ["", " ", "rating:e or", "a b", "a\tb", "a\nb"])
      expect(isTag(tag)).toBe(false);
  });
});
