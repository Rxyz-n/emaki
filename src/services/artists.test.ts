import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getArtist, getArtists, getMostUsedArtists } from "./artists";

// cacheLife only works inside the Next.js runtime.
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => vi.stubGlobal("fetch", fetchMock));
afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

function answerWith(fields: object) {
  fetchMock.mockResolvedValue(
    Response.json([
      {
        name: "wlop",
        other_names: [],
        urls: [],
        is_banned: false,
        is_deleted: false,
        ...fields,
      },
    ]),
  );
}

const active = (...urls: string[]) =>
  urls.map((url) => ({ url, is_active: true }));

describe("getArtist", () => {
  it("asks for the artist, with the links", async () => {
    answerWith({});
    await getArtist("wlop");
    const { pathname, searchParams } = new URL(
      String(fetchMock.mock.calls[0][0]),
    );
    expect(pathname).toBe("/artists.json");
    expect(searchParams.get("search[name]")).toBe("wlop");
    // Danbooru leaves the links out unless asked for.
    expect(searchParams.get("only")?.split(",")).toContain("urls");
  });

  it("is null if there is no such artist", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    expect(await getArtist("hatsune_miku")).toBeNull();
  });

  it("is null for an old name of an artist", async () => {
    answerWith({ name: "sgr_jj", is_deleted: true });
    expect(await getArtist("sgr_jj")).toBeNull();
  });

  it("says if the artist is banned", async () => {
    answerWith({ is_banned: true });
    expect(await getArtist("wlop")).toMatchObject({ isBanned: true });
  });

  it("leaves email addresses out of the other names", async () => {
    answerWith({
      other_names: ["wang_ling", "someone@example.com", "eo@2日目メ24b"],
    });
    expect((await getArtist("wlop"))?.otherNames).toEqual([
      "wang_ling",
      "eo@2日目メ24b",
    ]);
  });

  it("keeps one link per site, in a fixed order", async () => {
    answerWith({
      urls: active(
        "https://wlop9.lofter.com",
        "https://wlopwl.lofter.com",
        "https://azz.net/wlop",
        "https://x.com/wlopwangling",
        "https://www.pixiv.net/users/2188232",
      ),
    });
    expect((await getArtist("wlop"))?.links).toEqual([
      { site: "Pixiv", url: "https://www.pixiv.net/users/2188232" },
      { site: "X", url: "https://x.com/wlopwangling" },
      { site: "Lofter", url: "https://wlop9.lofter.com" },
    ]);
  });

  it("leaves out links that no longer work", async () => {
    answerWith({
      urls: [{ url: "https://x.com/wlop", is_active: false }],
    });
    expect((await getArtist("wlop"))?.links).toEqual([]);
  });

  it.each([
    ["Pixiv", "https://www.pixiv.net/users/4920496"],
    ["X", "https://x.com/dairi0610"],
    ["Fanbox", "https://dairi.fanbox.cc"],
    ["Skeb", "https://skeb.jp/@dairi155"],
    ["Bluesky", "https://bsky.app/profile/kou-hiyoyo1113.bsky.social"],
    ["Instagram", "https://www.instagram.com/bkub_official/"],
    ["YouTube", "https://www.youtube.com/@dairi-haruka"],
    ["YouTube", "https://www.youtube.com/channel/UCK6qX_wjeAaBREgo-qNTTDg"],
    ["Bilibili", "https://space.bilibili.com/26633150"],
    ["Weibo", "https://www.weibo.com/u/1804342520"],
    ["Tumblr", "https://wlopwangling.tumblr.com"],
    ["DeviantArt", "https://www.deviantart.com/wlop"],
    ["ArtStation", "https://www.artstation.com/wlop"],
    ["Patreon", "https://www.patreon.com/wlop"],
    ["Lofter", "https://wlop9.lofter.com"],
    [
      "Rednote",
      "https://www.xiaohongshu.com/user/profile/60e6d275000000000101f18f",
    ],
    ["Postype", "https://www.postype.com/@re-ghotion"],
    ["Niconico", "https://www.nicovideo.jp/user/3494232"],
  ])("finds the %s profile %s", async (site, url) => {
    answerWith({ urls: active(url) });
    expect((await getArtist("wlop"))?.links).toEqual([{ site, url }]);
  });

  it.each([
    "https://www.pixiv.net/stacc/wlop",
    "https://www.pixiv.net/fanbox/creator/4920496",
    "https://sketch.pixiv.net/@dairisogebugonbuto",
    "https://x.com/i/user/1256015021294772224",
    "https://bsky.app/profile/did:plc:yrmvz5n6csc3tihd42ak7hii",
    "https://www.instagram.com/uid/66431771700",
    "https://www.youtube.com/playlist?list=PL-RpAexkhr76XC",
    "https://www.weibo.com/n/Navigavi",
    "https://www.tumblr.com/blog/view/t:-bvxnABuneJhrkqoXOrKrA",
    "https://www.patreon.com/user?u=72217715",
    "https://www.lofter.com/mentionredirect.do?blogId=533177051",
    "https://dic.nicovideo.jp/id/4317393",
  ])("ignores %s, another link to the same account", async (url) => {
    answerWith({ urls: active(url) });
    expect((await getArtist("wlop"))?.links).toEqual([]);
  });
});

describe("getArtists", () => {
  const apiArtist = (name: string, fields = {}) => ({
    name,
    other_names: [],
    urls: [],
    is_banned: false,
    is_deleted: false,
    tag: { post_count: 7 },
    ...fields,
  });

  it("asks for all artists at once, with the number of posts", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    await getArtists(["wlop", "dairi"]);
    expect(fetchMock).toHaveBeenCalledOnce();
    const { pathname, searchParams } = new URL(
      String(fetchMock.mock.calls[0][0]),
    );
    expect(pathname).toBe("/artists.json");
    expect(searchParams.get("search[name_comma]")).toBe("wlop,dairi");
    // Danbooru sends only 20 unless asked for more.
    expect(searchParams.get("limit")).toBe("2");
    expect(searchParams.get("only")).toContain("tag[post_count]");
  });

  it("filters names and links like the page of the artist", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        apiArtist("wlop", {
          other_names: ["wang_ling", "someone@example.com"],
          urls: active("https://azz.net/wlop", "https://x.com/wlopwangling"),
        }),
      ]),
    );
    expect(await getArtists(["wlop"])).toEqual([
      {
        name: "wlop",
        otherNames: ["wang_ling"],
        links: [{ site: "X", url: "https://x.com/wlopwangling" }],
        isBanned: false,
        postCount: 7,
      },
    ]);
  });

  it("leaves out old names of artists", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        apiArtist("sgr_jj", { is_deleted: true }),
        apiArtist("wlop"),
      ]),
    );
    const artists = await getArtists(["sgr_jj", "wlop"]);
    expect(artists.map(({ name }) => name)).toEqual(["wlop"]);
  });
});

describe("getMostUsedArtists", () => {
  it("asks for the artists with the most posts, without banned and deleted ones", async () => {
    fetchMock.mockResolvedValue(
      Response.json([{ name: "dairi" }, { name: "ebifurya" }]),
    );

    expect(await getMostUsedArtists()).toEqual(["dairi", "ebifurya"]);
    const { searchParams } = new URL(String(fetchMock.mock.calls[0][0]));
    expect(Object.fromEntries(searchParams)).toEqual({
      "search[order]": "post_count",
      "search[is_banned]": "false",
      "search[is_deleted]": "false",
      only: "name",
      limit: "1000",
    });
  });

  it("throws when Danbooru sends none", async () => {
    fetchMock.mockResolvedValue(Response.json([]));
    await expect(getMostUsedArtists()).rejects.toThrow();
  });
});
