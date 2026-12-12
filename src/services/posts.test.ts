import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getFeedPage, isFeedPageParam } from "./posts";

// cacheLife only works inside the Next.js runtime.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();

function apiPost(id: number, fields = {}) {
  return {
    id,
    image_width: 1200,
    image_height: 1600,
    file_url: `https://cdn.donmai.us/original/${id}.png`,
    tag_string_artist: "some_artist",
    tag_string_copyright: "blue_archive",
    media_asset: {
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
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe("getFeedPage", () => {
  it("asks for SFW posts by rank on Hot", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    await getFeedPage("hot", null);
    expect(requestedParams().get("tags")).toBe("order:rank rating:g");
    expect(requestedParams().has("page")).toBe(false);
  });

  it("asks for SFW posts after the cursor on New", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    await getFeedPage("new", "b123");
    expect(requestedParams().get("tags")).toBe("rating:g");
    expect(requestedParams().get("page")).toBe("b123");
  });

  it("sends a User-Agent, without which Cloudflare answers 403", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    await getFeedPage("new", null);
    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get("user-agent")).toBeTruthy();
  });

  it("keeps only the fields the cards use", async () => {
    fetchMock.mockResolvedValue(Response.json([apiPost(7)]));
    const { posts } = await getFeedPage("new", null);
    expect(posts).toEqual([
      {
        id: 7,
        imageUrl: "https://cdn.donmai.us/720x720/7.webp",
        previewUrl: "https://cdn.donmai.us/180x180/7.jpg",
        width: 1200,
        height: 1600,
        copyright: "blue archive",
        artist: "some_artist",
      },
    ]);
  });

  it("handles several or missing artists and copyrights", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        apiPost(2, { tag_string_artist: "a b", tag_string_copyright: "x_y z" }),
        apiPost(1, { tag_string_artist: "", tag_string_copyright: "" }),
      ]),
    );
    const { posts } = await getFeedPage("new", null);
    expect(posts.map(({ artist, copyright }) => [artist, copyright])).toEqual([
      ["a, b", "x y"],
      ["Unknown artist", ""],
    ]);
  });

  it("drops hidden posts but still pages past them", async () => {
    const hidden = apiPost(5, { file_url: undefined, media_asset: {} });
    fetchMock.mockResolvedValue(Response.json([apiPost(6), hidden]));
    const { posts, nextPage } = await getFeedPage("new", null);
    expect(posts.map((post) => post.id)).toEqual([6]);
    expect(nextPage).toBe("b5");
  });

  it("pages Hot by number, because order:rank ignores id cursors", async () => {
    fetchMock.mockImplementation(async () => Response.json([apiPost(9)]));
    expect((await getFeedPage("hot", null)).nextPage).toBe("2");
    expect((await getFeedPage("hot", "2")).nextPage).toBe("3");
  });

  it("has no next page after an empty one", async () => {
    fetchMock.mockImplementation(async () => Response.json([]));
    expect((await getFeedPage("hot", "150")).nextPage).toBeNull();
    expect((await getFeedPage("new", "b1")).nextPage).toBeNull();
  });

  it("throws when Danbooru answers with an error", async () => {
    fetchMock.mockResolvedValue(new Response("blocked", { status: 403 }));
    await expect(getFeedPage("hot", null)).rejects.toThrow("403");
  });
});

describe("isFeedPageParam", () => {
  it("accepts each tab's own format only", () => {
    expect(isFeedPageParam("hot", "2")).toBe(true);
    expect(isFeedPageParam("new", "b123")).toBe(true);
    expect(isFeedPageParam("hot", "b123")).toBe(false);
    expect(isFeedPageParam("new", "2")).toBe(false);
    for (const page of ["", "0", "-1", "1001", "b", "2&tags=x"]) {
      expect(isFeedPageParam("hot", page)).toBe(false);
      expect(isFeedPageParam("new", page)).toBe(false);
    }
  });
});
