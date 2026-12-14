import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  getBanner,
  getDailyRanking,
  getFeedPage,
  getHotArtists,
  getLastPage,
  getPost,
  getPreviewImage,
  getRelatedPosts,
  getSimilarPosts,
  isFeedPageParam,
  isPostId,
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
    rating: "g",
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
        artists: ["some_artist"],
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
    expect(posts.map(({ artists }) => artists)).toEqual([["a", "b"], []]);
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

  it("ends numbered feeds at page 1000, the last one Danbooru has", async () => {
    fetchMock.mockImplementation(async () => Response.json([apiPost(9)]));
    expect((await getFeedPage("hot", "999", safe)).nextPage).toBe("1000");
    expect((await getFeedPage("hot", "1000", safe)).nextPage).toBeNull();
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
    fetchMock.mockResolvedValue(Response.json([apiPost(7)]));
    await getDailyRanking("nsfw");
    expect(requestedParams().get("tags")).toBe(
      "order:score rating:q,e date:2026-12-11",
    );
  });

  it("uses Danbooru's time zone, not UTC", async () => {
    // Still 11 December in New York.
    vi.setSystemTime("2026-12-12T04:59:00Z");
    fetchMock.mockResolvedValue(Response.json([apiPost(7)]));
    await getDailyRanking("safe");
    expect(requestedParams().get("tags")).toContain("date:2026-12-10");
  });

  it.each([
    // 00:30 on 15 March. The clock went forward on the 14th, a day of 23 hours.
    ["2027-03-15T04:30:00Z", "2027-03-14"],
    // 23:30 on 7 November. The clock went back that day, a day of 25 hours.
    ["2027-11-08T04:30:00Z", "2027-11-06"],
  ])(
    "finds yesterday when New York changes its clock (%s)",
    async (now, day) => {
      vi.setSystemTime(now);
      fetchMock.mockResolvedValue(Response.json([apiPost(7)]));
      await getDailyRanking("safe");
      expect(requestedParams().get("tags")).toContain(`date:${day}`);
    },
  );

  // Otherwise the empty list is cached, and the ranking stays blank for an hour.
  it("fails when Danbooru sends no posts", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    await expect(getDailyRanking("safe")).rejects.toThrow("no posts");
  });
});

describe("getPreviewImage", () => {
  it("is the first Safe image of the list", async () => {
    fetchMock.mockResolvedValue(
      Response.json([apiPost(1, { file_url: undefined }), apiPost(2)]),
    );
    expect(await getPreviewImage("top-all", { tag: "azur_lane" })).toBe(
      "https://cdn.donmai.us/720x720/2.webp",
    );
    expect(requestedParams().get("tags")).toBe(
      "azur_lane order:score rating:g",
    );
  });

  it("is the hottest Safe image without a tag", async () => {
    fetchMock.mockResolvedValue(Response.json([apiPost(1)]));
    expect(await getPreviewImage("hot")).toBe(
      "https://cdn.donmai.us/720x720/1.webp",
    );
    expect(requestedParams().get("tags")).toBe("order:rank rating:g");
  });

  it("can be a later image, for pages that share a list", async () => {
    fetchMock.mockResolvedValue(
      Response.json([1, 2, 3].map((id) => apiPost(id))),
    );
    expect(await getPreviewImage("hot", { index: 2 })).toBe(
      "https://cdn.donmai.us/720x720/3.webp",
    );
  });

  it.each([
    ["there are no Safe posts", () => Response.json([])],
    ["Danbooru fails", () => new Response("no", { status: 500 })],
  ])("is missing when %s", async (_, response) => {
    fetchMock.mockResolvedValue(response());
    expect(
      await getPreviewImage("top-all", { tag: "azur_lane" }),
    ).toBeUndefined();
  });
});

describe("getBanner", () => {
  const withSample = (id: number, duration: number | null = null) => {
    const { media_asset } = apiPost(id);
    const sample = {
      type: "sample",
      url: `https://cdn.donmai.us/sample/sample-${id}.jpg`,
    };
    return {
      media_asset: { duration, variants: [...media_asset.variants, sample] },
    };
  };

  it("is the best post of the artist in this rating", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        apiPost(1, { ...withSample(1), file_size: 5_300_000 }),
        apiPost(2),
      ]),
    );
    expect(await getBanner("wlop", "safe")).toEqual({
      url: "https://cdn.donmai.us/sample/sample-1.jpg",
      originalUrl: "https://cdn.donmai.us/original/1.png",
      width: 1200,
      height: 1600,
    });
    expect(requestedParams().get("tags")).toBe("wlop order:score rating:g");
  });

  it("skips posts without an image", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        apiPost(1, { file_url: undefined }),
        apiPost(2, { file_size: 1_000_000 }),
      ]),
    );
    expect(await getBanner("wlop", "safe")).toMatchObject({
      originalUrl: "https://cdn.donmai.us/original/2.png",
    });
  });

  it("is null if there are no images", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    expect(await getBanner("wlop", "safe")).toBeNull();
  });

  it("shows the original at once if there is no sample", async () => {
    fetchMock.mockResolvedValue(
      Response.json([apiPost(1, { file_size: 90_000 })]),
    );
    expect(await getBanner("wlop", "safe")).toMatchObject({
      url: "https://cdn.donmai.us/original/1.png",
    });
  });

  it("keeps the sample of an original of 10 MB or more", async () => {
    fetchMock.mockResolvedValue(
      Response.json([apiPost(1, { ...withSample(1), file_size: 10_000_000 })]),
    );
    expect(await getBanner("wlop", "safe")).toMatchObject({
      url: "https://cdn.donmai.us/sample/sample-1.jpg",
      originalUrl: null,
    });
  });

  it("shows a still of posts that move", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        apiPost(1, { ...withSample(1, 4.2), file_ext: "zip", file_size: 9 }),
      ]),
    );
    expect(await getBanner("wlop", "safe")).toMatchObject({
      url: "https://cdn.donmai.us/720x720/1.webp",
      originalUrl: null,
    });
  });
});

describe("getHotArtists", () => {
  const by = (id: number, artists: string, fields = {}) =>
    apiPost(id, { tag_string_artist: artists, ...fields });

  it("asks once, for the first 200 posts of Hot in this rating", async () => {
    fetchMock.mockResolvedValue(Response.json([by(1, "wlop")]));
    await getHotArtists("nsfw");
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(requestedParams().get("tags")).toBe("order:rank rating:q,e");
    expect(requestedParams().get("limit")).toBe("200");
  });

  it("lists each artist once, in the order of Hot, with their first post", async () => {
    fetchMock.mockResolvedValue(
      Response.json([by(3, "wlop"), by(1, "dairi"), by(2, "wlop")]),
    );
    expect(await getHotArtists("safe")).toEqual([
      {
        name: "wlop",
        imageUrl: "https://cdn.donmai.us/360x360/3.jpg",
        previewUrl: "https://cdn.donmai.us/180x180/3.jpg",
      },
      {
        name: "dairi",
        imageUrl: "https://cdn.donmai.us/360x360/1.jpg",
        previewUrl: "https://cdn.donmai.us/180x180/1.jpg",
      },
    ]);
  });

  it("counts only the first artist of a post", async () => {
    fetchMock.mockResolvedValue(Response.json([by(1, "wlop dairi")]));
    const artists = await getHotArtists("safe");
    expect(artists.map(({ name }) => name)).toEqual(["wlop"]);
  });

  it("skips posts without an artist or an image", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        by(1, ""),
        by(2, "wlop", { file_url: undefined }),
        by(3, "dairi"),
      ]),
    );
    const artists = await getHotArtists("safe");
    expect(artists.map(({ name }) => name)).toEqual(["dairi"]);
  });

  it("keeps every artist of the 200 posts", async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        Array.from({ length: 200 }, (_, id) => by(id, `artist_${id}`)),
      ),
    );
    expect(await getHotArtists("safe")).toHaveLength(200);
  });

  // Otherwise the empty list is cached, and the page stays blank for an hour.
  it("fails when Danbooru sends no posts", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    await expect(getHotArtists("safe")).rejects.toThrow("no artists");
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

describe("isPostId", () => {
  it("takes only positive whole numbers", () => {
    expect(["1", "12756172"].every(isPostId)).toBe(true);
    expect(["0", "-1", "1.5", "abc", "1?a=b", "1/2", ""].some(isPostId)).toBe(
      false,
    );
  });
});

const sample = {
  type: "sample",
  url: "https://cdn.donmai.us/sample/1.jpg",
};
const original = {
  type: "original",
  url: "https://cdn.donmai.us/original/1.png",
};

function detailedPost(fields = {}) {
  return apiPost(1, {
    created_at: "2026-12-12T23:30:00.000-05:00",
    score: 4,
    fav_count: 5,
    rating: "g",
    source: "https://x.com/a/status/1",
    pixiv_id: null,
    file_size: 855_607,
    is_banned: false,
    is_deleted: false,
    is_pending: false,
    is_flagged: false,
    tag_string_character: "",
    tag_string_general: "1girl solo",
    tag_string_meta: "highres",
    artist_commentary: null,
    media_asset: {
      duration: null,
      variants: [...apiPost(1).media_asset.variants, sample, original],
    },
    ...fields,
  });
}

async function postFrom(fields = {}) {
  fetchMock.mockResolvedValue(Response.json(detailedPost(fields)));
  const post = await getPost(1);
  if (!post) throw new Error("No post");
  return post;
}

/** The media of a post that moves, with these variants besides the still images. */
async function mediaOf(
  file_ext: string,
  duration: number | null,
  variants: object[],
) {
  const stills = apiPost(1).media_asset.variants;
  const post = await postFrom({
    file_ext,
    media_asset: { duration, variants: [...stills, ...variants] },
  });
  return post.media;
}

describe("getPost", () => {
  it("keeps the facts about the post", async () => {
    expect(await postFrom()).toMatchObject({
      id: 1,
      // 12 December in New York is already the 13th in UTC.
      date: "12 Dec 2026",
      score: 4,
      favorites: 5,
      fileType: "PNG",
      fileSize: 855_607,
      rating: "General",
      status: "Active",
      copyright: "blue archive",
      tags: {
        artist: ["some_artist"],
        copyright: ["blue_archive"],
        character: [],
        general: ["1girl", "solo"],
        meta: ["highres"],
      },
      commentary: null,
    });
  });

  it.each([
    [{ is_pending: true }, "Pending"],
    [{ is_flagged: true }, "Flagged"],
    [{ is_deleted: true }, "Deleted"],
    [{ is_deleted: true, is_banned: true }, "Banned"],
  ])("knows the status of %j", async (fields, status) => {
    expect((await postFrom(fields)).status).toBe(status);
  });

  it("uses the artist's own words, not the translation", async () => {
    const commentary = {
      original_title: "題名",
      original_description: "説明",
      translated_title: "Title",
      translated_description: "Text",
    };
    expect(
      (await postFrom({ artist_commentary: commentary })).commentary,
    ).toEqual({ title: "題名", description: "説明" });
  });

  it("has no commentary when only a translation exists", async () => {
    const commentary = {
      original_title: "",
      original_description: "",
      translated_title: "Title",
    };
    expect(
      (await postFrom({ artist_commentary: commentary })).commentary,
    ).toBeNull();
  });

  it("shows the sample of a still image first", async () => {
    expect(await mediaOf("png", null, [sample, original])).toMatchObject({
      type: "image",
      url: sample.url,
      originalUrl: original.url,
    });
  });

  it("shows the original of a small image and of one that moves", async () => {
    for (const media of [
      await mediaOf("png", null, [original]),
      await mediaOf("gif", 1, [original]),
      // The sample of an animated image is a still.
      await mediaOf("png", 5, [sample, original]),
    ])
      expect(media).toMatchObject({ type: "image", url: original.url });
  });

  it("plays videos from the original and ugoira from the sample", async () => {
    expect(await mediaOf("mp4", 4.8, [original])).toMatchObject({
      type: "video",
      url: original.url,
    });
    expect(await mediaOf("zip", 2.5, [sample, original])).toMatchObject({
      type: "ugoira",
      url: sample.url,
    });
  });

  it("has no media when the post is banned", async () => {
    const post = await postFrom({
      is_banned: true,
      file_url: undefined,
      media_asset: { duration: null },
    });
    expect(post).toMatchObject({ media: null, width: 1200, height: 1600 });
  });

  it("is null when there is nothing to show", async () => {
    // Danbooru hides the file from guests.
    fetchMock.mockResolvedValue(
      Response.json(detailedPost({ file_url: undefined })),
    );
    expect(await getPost(1)).toBeNull();
    // A Flash file has no images.
    fetchMock.mockResolvedValue(
      Response.json(
        detailedPost({
          file_ext: "swf",
          media_asset: { duration: null, variants: [original] },
        }),
      ),
    );
    expect(await getPost(1)).toBeNull();
  });

  it("is null for an unknown id, but throws on other errors", async () => {
    fetchMock.mockResolvedValue(Response.json({}, { status: 404 }));
    expect(await getPost(1)).toBeNull();
    fetchMock.mockResolvedValue(Response.json({}, { status: 500 }));
    await expect(getPost(1)).rejects.toThrow("500");
  });
});

describe("getRelatedPosts", () => {
  type Fields = { parent_id?: number; rating?: string; is_deleted?: boolean };

  /** Danbooru with only these posts. Gives the ids of the row that post 1 shows. */
  async function relatedIds(
    posts: Record<number, Fields>,
    rating: "all" | "safe" | "nsfw" = "safe",
  ) {
    const all = Object.entries(posts).map(([id, fields]) =>
      apiPost(Number(id), {
        has_visible_children: Object.values(posts).some(
          (child) => child.parent_id === Number(id) && !child.is_deleted,
        ),
        ...fields,
      }),
    );
    const post = await postFrom(all.find(({ id }) => id === 1));
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url) => {
      const tags = new URL(String(url)).searchParams.get("tags");
      const parentId = Number(tags?.match(/^parent:(\d+)$/)?.[1]);
      return Response.json(
        all.filter(
          ({ id, parent_id }) =>
            id === parentId || Number(parent_id) === parentId,
        ),
      );
    });
    return (await getRelatedPosts(post, rating)).map(({ id }) => id);
  }

  it("does not ask when the post has no parent or child", async () => {
    expect(await relatedIds({ 1: {} })).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lists the parent first, then its children from old to new", async () => {
    const posts = { 9: { parent_id: 7 }, 7: {}, 1: { parent_id: 7 } };
    expect(await relatedIds(posts)).toEqual([7, 1, 9]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("lists the children of a post without a parent", async () => {
    const posts = { 1: {}, 9: { parent_id: 1 }, 8: { parent_id: 1 } };
    expect(await relatedIds(posts)).toEqual([1, 8, 9]);
  });

  it.each([
    ["top", { 1: {}, 2: { parent_id: 1 }, 3: { parent_id: 1 } }, 1, 2, 3],
    ["middle", { 2: {}, 1: { parent_id: 2 }, 3: { parent_id: 2 } }, 2, 1, 3],
    ["end", { 2: {}, 3: { parent_id: 2 }, 1: { parent_id: 3 } }, 2, 1, 3],
  ])("lists every level from the %s", async (_, levels, ...ids) => {
    const posts = { ...levels, 4: { parent_id: 2 }, 5: { parent_id: 3 } };
    expect(await relatedIds(posts)).toEqual([...ids, 4, 5]);
  });

  it("finds posts past one that the rating or a deletion leaves out", async () => {
    const posts = {
      1: { parent_id: 2 },
      2: { parent_id: 3, rating: "e" },
      3: { parent_id: 4, is_deleted: true },
      4: {},
    };
    expect(await relatedIds(posts)).toEqual([4, 1]);
  });

  it("filters by rating but keeps the current post", async () => {
    const posts = {
      1: { parent_id: 2, rating: "e" },
      2: {},
      3: { parent_id: 2, rating: "s" },
      4: { parent_id: 2, rating: "q" },
    };
    expect(await relatedIds(posts, "safe")).toEqual([2, 1]);
    expect(await relatedIds(posts, "nsfw")).toEqual([1, 4]);
    expect(await relatedIds(posts, "all")).toEqual([2, 1, 3, 4]);
  });

  it("is empty when only the current post is left", async () => {
    const posts = { 1: { parent_id: 2 }, 2: { is_deleted: true } };
    expect(await relatedIds(posts)).toEqual([]);
  });

  it("stops after 10 requests", async () => {
    const chain = Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => [i + 1, { parent_id: i + 2 }]),
    );
    expect(await relatedIds(chain)).toHaveLength(11);
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });
});

describe("getSimilarPosts", () => {
  type Fields = { general?: string; artist?: string; parent_id?: number };

  /** Danbooru with these tags, and these posts for each tag. Gives the ids that post 1 shows. */
  async function similarIds(
    own: object,
    posts: Record<string, Record<number, Fields>>,
    counts: Record<string, number> = {},
    rating: "all" | "safe" | "nsfw" = "safe",
  ) {
    const post = await postFrom(own);
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (input) => {
      const url = new URL(String(input));
      if (url.pathname === "/tags.json")
        return Response.json(
          Object.entries(counts).map(([name, post_count]) => ({
            name,
            post_count,
          })),
        );
      const tags = url.searchParams.get("tags")!;
      const parentId = Number(tags.match(/^parent:(\d+)$/)?.[1]);
      const found = parentId
        ? Object.assign({}, ...Object.values(posts))
        : posts[tags.split(" ")[0]];
      return Response.json(
        Object.entries<Fields>(found ?? {})
          .map(([id, { general = "", artist = "", ...fields }]) =>
            apiPost(Number(id), {
              tag_string_general: general,
              tag_string_artist: artist,
              tag_string_character: "",
              ...fields,
            }),
          )
          .filter(
            ({ id, parent_id }) =>
              !parentId || id === parentId || Number(parent_id) === parentId,
          ),
      );
    });
    return (await getSimilarPosts(post, rating)).map(({ id }) => id);
  }

  /** The searches for posts, without those for related posts. */
  const searches = () =>
    fetchMock.mock.calls
      .map(([url]) => new URL(String(url)))
      .filter(({ pathname }) => pathname === "/posts.json")
      .map(({ searchParams }) => [
        searchParams.get("tags"),
        searchParams.get("limit"),
      ])
      .filter(([tags]) => !tags?.startsWith("parent:"));

  const miku = { tag_string_character: "miku" };

  it("asks once, for the best posts of the character", async () => {
    expect(await similarIds(miku, { miku: { 2: {}, 3: {} } })).toEqual([2, 3]);
    expect(searches()).toEqual([["miku order:score rating:g", "200"]]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("filters by rating", async () => {
    await similarIds(miku, {}, {}, "nsfw");
    await similarIds(miku, {}, {}, "all");
    expect(searches()).toEqual([["miku order:score", "200"]]);
  });

  it("puts the posts with the most and rarest tags in common first", async () => {
    const posts = {
      2: { general: "1girl hat" },
      3: { general: "1girl solo" },
      4: { general: "1girl solo umbrella" },
      5: { general: "1girl solo" },
      6: { general: "1girl umbrella rain" },
    };
    const own = { ...miku, tag_string_general: "1girl solo umbrella rain" };
    expect(await similarIds(own, { miku: posts })).toEqual([6, 4, 3, 5, 2]);
  });

  it.each([
    [
      "the rarest with enough posts",
      { base: 9000, outfit: 40, crowd: 50_000 },
      "base",
    ],
    ["the most common when all are rare", { base: 300, outfit: 40 }, "base"],
  ])("of several characters, uses %s", async (_, counts, name) => {
    await similarIds({ tag_string_character: "base crowd outfit" }, {}, counts);
    expect(searches()).toEqual([[`${name} order:score rating:g`, "200"]]);
  });

  const noCharacter = { tag_string_general: "a b c d e f" };

  it("uses 3 rare tags without a character, but not the rarest or the huge ones", async () => {
    const ids = await similarIds(
      noCharacter,
      { b: { 2: {}, 3: {} }, c: { 3: {} }, d: { 4: {} } },
      { a: 9999, f: 1_000_001, e: 90_000, d: 30_000, b: 10_000, c: 20_000 },
    );
    expect(ids).toEqual([2, 3, 4]);
    expect(searches()).toEqual([
      ["b order:score rating:g", "100"],
      ["c order:score rating:g", "100"],
      ["d order:score rating:g", "100"],
    ]);
  });

  it("without a character, trusts tags that are rare on Danbooru", async () => {
    const posts = {
      2: { general: "torii 1girl" },
      3: { general: "torii 1girl" },
      4: { general: "1girl" },
      5: { general: "torii" },
    };
    const own = { tag_string_general: "torii 1girl" };
    const counts = { torii: 17_000, "1girl": 7_000_000 };
    expect(await similarIds(own, { torii: posts }, counts)).toEqual([
      5, 2, 3, 4,
    ]);
  });

  it("is empty when no tag is common enough", async () => {
    expect(await similarIds(noCharacter, {}, { a: 9999 })).toEqual([]);
    expect(searches()).toEqual([]);
  });

  it("leaves out the post itself and its related posts", async () => {
    const posts = { 1: { parent_id: 2 }, 2: {}, 3: { parent_id: 2 }, 4: {} };
    expect(
      await similarIds({ ...miku, parent_id: 2 }, { miku: posts }),
    ).toEqual([4]);
  });

  it("keeps the best post of each family", async () => {
    const posts = {
      // 12 is a child of 11, which is a child of 10.
      12: { parent_id: 11 },
      11: { parent_id: 10 },
      10: {},
      // Their parent is not among the posts.
      21: { parent_id: 20 },
      22: { parent_id: 20 },
    };
    expect(await similarIds(miku, { miku: posts })).toEqual([10, 21]);
  });
});
