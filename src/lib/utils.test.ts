import { describe, expect, it } from "vitest";

import {
  decodeTag,
  downloadUrl,
  dtextIntro,
  emptyFeed,
  formatBytes,
  formatDuration,
  linkPreview,
  pageHref,
  pageItems,
  parseDtext,
  pickUnseen,
  postTitle,
  sourceLink,
  tagHref,
} from "./utils";

describe("formatDuration", () => {
  it.each([
    [0.33, "0:01"],
    [2, "0:02"],
    [48.009138, "0:49"],
    [59.5, "1:00"],
    [124.319637, "2:05"],
  ])("formats %s seconds as %s", (seconds, text) => {
    expect(formatDuration(seconds)).toBe(text);
  });
});

describe("decodeTag", () => {
  it("decodes an encoded tag", () => {
    expect(decodeTag("fate%2Fgrand_order")).toBe("fate/grand_order");
    expect(decodeTag("100%25_orange_juice")).toBe("100%_orange_juice");
  });

  it("keeps a tag that is already decoded", () => {
    expect(decodeTag("fate/grand_order")).toBe("fate/grand_order");
    expect(decodeTag("100%_orange_juice")).toBe("100%_orange_juice");
  });
});

describe("tagHref", () => {
  it("links to the tag page", () => {
    expect(tagHref("fate/grand_order", "copyright")).toBe(
      "/tags/fate%2Fgrand_order",
    );
    expect(tagHref("solo")).toBe("/tags/solo");
  });

  it("links artists to their own page", () => {
    expect(tagHref("chizu_(421ooouy)", "artist")).toBe(
      "/artists/chizu_(421ooouy)",
    );
  });
});

describe("dtextIntro", () => {
  it.each([
    ["[[miHoYo]]", "miHoYo"],
    ["[[mihoyo|miHoYo]]", "miHoYo"],
    ["[[Steam (Platform)|]]", "Steam"],
    ["[[Witch (madoka magica)|]]es", "Witches"],
    ["[b]Genshin Impact[/b] and [B]Hayase[/B]", "Genshin Impact and Hayase"],
    ["[i][[touhou_hisoutensoku|Hisoutensoku]][/i]", "Hisoutensoku"],
    ['by "Cover Corp":https://cover-corp.com/en/company.', "by Cover Corp."],
    ['("noise":https://a.org/b#c), and', "(noise), and"],
    ['"pixiv Requests":[https://pixiv.help/a].', "pixiv Requests."],
    ['"Touhou Mugs":/pools/5870 series', "Touhou Mugs series"],
    ["equal to {{mpixels:>=7.7}}.", "equal to mpixels:>=7.7."],
    ['The "Youkai of the Dusk": a boss', 'The "Youkai of the Dusk": a boss'],
    ["He [spoiler]dies[/spoiler] later", "He later"],
  ])("turns %s into plain text", (dtext, text) => {
    expect(dtextIntro(dtext)).toBe(text);
  });

  it("keeps the first paragraph only, on one line", () => {
    expect(dtextIntro("\r\nOne.\r\nTwo. \r\n\r\nThree.")).toBe("One. Two.");
  });

  it("stops at a heading, list or image right under the paragraph", () => {
    for (const next of ["h4. Games", "* [[Touhou]]", "!post #1: Sheet"])
      expect(dtextIntro(`A character.\r\n${next}`)).toBe("A character.");
  });

  it("is empty when the page does not start with text", () => {
    for (const body of ["", "h4. Characters\n* [[A]]", "* [[A]]", "!post #1"])
      expect(dtextIntro(body)).toBe("");
  });
});

describe("pageHref", () => {
  it("adds the page to the view's other params, and opens at the feed", () => {
    expect(pageHref("/", 3)).toBe("/?page=3#feed");
    expect(pageHref("/tags/a%2Fb?tab=new", 3)).toBe(
      "/tags/a%2Fb?tab=new&page=3#feed",
    );
  });

  it("leaves page 1 out", () => {
    expect(pageHref("/?tab=new", 1)).toBe("/?tab=new#feed");
  });
});

describe("emptyFeed", () => {
  it("says that other ratings are hidden on Safe", () => {
    expect(emptyFeed({ rating: "safe", type: "all" })).toEqual({
      message: "No Safe posts. Change Rating in Advanced to see more.",
      canReset: false,
    });
  });

  it("does not blame the filters when there are none", () => {
    expect(emptyFeed({ rating: "all", type: "all" })).toEqual({
      message: "No posts yet.",
      canReset: false,
    });
  });

  it.each([
    ["nsfw", "all"],
    ["safe", "video"],
    ["all", "image"],
  ] as const)("offers a reset on rating %s and type %s", (rating, type) => {
    expect(emptyFeed({ rating, type })).toEqual({
      message: "No posts match your filters.",
      canReset: true,
    });
  });

  it("blames the page past the last one, not the filters", () => {
    expect(emptyFeed({ rating: "nsfw", type: "video" }, 9)).toEqual({
      message: "No posts on this page.",
      canReset: false,
    });
    expect(emptyFeed({ rating: "nsfw", type: "video" }, 1).canReset).toBe(true);
  });
});

describe("pageItems", () => {
  it.each([
    [1, 1, [1]],
    [2, 7, [1, 2, 3, 4, 5, 6, 7]],
    [1, 156, [1, 2, 3, 4, 5, "…", 156]],
    [4, 156, [1, 2, 3, 4, 5, "…", 156]],
    [5, 156, [1, "…", 4, 5, 6, "…", 156]],
    [152, 156, [1, "…", 151, 152, 153, "…", 156]],
    [153, 156, [1, "…", 152, 153, 154, 155, 156]],
    [156, 156, [1, "…", 152, 153, 154, 155, 156]],
  ])("on page %i of %i", (page, lastPage, items) => {
    expect(pageItems(page, lastPage)).toEqual(items);
  });

  it("shows the last pages when the page is past the end", () => {
    expect(pageItems(500, 156)).toEqual([1, "…", 152, 153, 154, 155, 156]);
  });
});

describe("formatBytes", () => {
  it.each([
    [300, "1 KB"],
    [855_607, "856 KB"],
    [999_600, "1 MB"],
    [4_700_000, "4.7 MB"],
    [18_512_345, "18.5 MB"],
  ])("formats %i bytes as %s", (bytes, text) => {
    expect(formatBytes(bytes)).toBe(text);
  });
});

describe("linkPreview", () => {
  it("shows the image large", () => {
    expect(linkPreview("1.webp")).toMatchObject({
      openGraph: { siteName: "Emaki", images: ["1.webp"] },
      twitter: { card: "summary_large_image" },
    });
  });

  it("adds nothing without an image", () => {
    expect(linkPreview(undefined)).toEqual({});
  });
});

describe("postTitle", () => {
  it("names the series and the artist", () => {
    const post = { copyright: "zenless zone zero", artist: "takeawatch" };
    expect(postTitle(post)).toBe("zenless zone zero artwork by takeawatch");
  });

  it("starts with the artwork when there is no series", () => {
    expect(postTitle({ copyright: "", artist: "someone" })).toBe(
      "artwork by someone",
    );
  });
});

describe("downloadUrl", () => {
  const fileUrl = "https://cdn.donmai.us/original/4e/84/4e84.jpg";
  const nameOf = (tags: Partial<Parameters<typeof downloadUrl>[1]>) =>
    downloadUrl(fileUrl, {
      character: [],
      copyright: [],
      artist: [],
      ...tags,
    }).slice("https://cdn.donmai.us/original/4e/84/".length);

  it("names the file after the character, the series and the artist", () => {
    expect(
      nameOf({
        character: ["zani_(wuthering_waves)"],
        copyright: ["wuthering_waves"],
        artist: ["re0n"],
      }),
    ).toBe("__zani_wuthering_waves_drawn_by_re0n__4e84.jpg?download=1");
  });

  it("keeps only letters and numbers", () => {
    expect(
      nameOf({ copyright: ["fate/grand_order"], artist: ["kanon_(pixiv3)"] }),
    ).toBe("__fate_grand_order_drawn_by_kanon_pixiv3__4e84.jpg?download=1");
  });

  it("names at most 3 characters, each once, and one series", () => {
    expect(
      nameOf({
        character: ["a_(x)", "a_(y)", "b", "c", "d"],
        copyright: ["s", "t"],
      }),
    ).toBe("__a_and_b_and_c_s__4e84.jpg?download=1");
  });

  it("keeps the name of the file when there are no tags", () => {
    expect(nameOf({})).toBe("4e84.jpg?download=1");
  });
});

describe("sourceLink", () => {
  it("links to the Pixiv page, not to the image file", () => {
    expect(
      sourceLink("https://i.pximg.net/img-original/img/1_p0.png", 153152856),
    ).toEqual({
      label: "View on Pixiv",
      href: "https://www.pixiv.net/artworks/153152856",
    });
  });

  it.each([
    ["https://x.com/someone/status/1", "View on X"],
    ["https://twitter.com/someone/status/1", "View on X"],
    ["https://someone.lofter.com/post/1", "View on Lofter"],
    ["https://www.xiaohongshu.com/explore/1?a=b", "View on Rednote"],
    ["https://seiga.nicovideo.jp/seiga/im1", "View on Niconico"],
    ["https://pbs.twimg.com/media/1.jpg", "View source"],
    ["https://notx.com/1", "View source"],
  ])("names the site of %s", (source, label) => {
    expect(sourceLink(source, null)).toEqual({ label, href: source });
  });

  it.each(["", "file://scan.png", "Some artbook", "javascript:alert(1)"])(
    "has no link for %j",
    (source) => expect(sourceLink(source, null)).toBeNull(),
  );
});

describe("parseDtext", () => {
  it("turns every way to write a link into a link", () => {
    expect(
      parseDtext(
        'X → <https://www.x.com/a> "#GGST":[https://x.com/hashtag/ギルティ] "shop":https://a.org/b, https://b.org/c?d=1。',
      ),
    ).toEqual([
      "X → ",
      { text: "x.com/a", href: "https://www.x.com/a" },
      " ",
      { text: "#GGST", href: "https://x.com/hashtag/ギルティ" },
      " ",
      { text: "shop", href: "https://a.org/b" },
      ", ",
      { text: "b.org/c?d=1", href: "https://b.org/c?d=1" },
      "。",
    ]);
  });

  it("links Pixiv ids to Pixiv, without Danbooru's own search link", () => {
    expect(
      parseDtext(
        'Last: [b]pixiv #152895200 "»":[/posts?tags=pixiv%3A152895200][/b]!',
      ),
    ).toEqual([
      "Last: ",
      {
        text: "pixiv #152895200",
        href: "https://www.pixiv.net/artworks/152895200",
      },
      "!",
    ]);
  });

  it("links paths to Danbooru", () => {
    expect(parseDtext('"here":[/pools/1]')).toEqual([
      { text: "here", href: "https://danbooru.donmai.us/pools/1" },
    ]);
  });

  it("keeps line breaks and drops other markup", () => {
    expect(
      parseDtext(
        "h2. ■ Dress\r\n\r\n[quote]\r\n[b]12/6[/b] [雨様]\r\n[/quote]",
      ),
    ).toEqual(["■ Dress\n\n12/6 [雨様]"]);
  });

  it("does not link other protocols", () => {
    const text = '"a":[javascript:alert(1)]';
    expect(parseDtext(text)).toEqual([text]);
  });

  it("is empty without text", () => {
    expect(parseDtext(" \r\n ")).toEqual([]);
  });
});

describe("pickUnseen", () => {
  const posts = [1, 2, 3, 4, 5].map((id) => ({ id }));
  const pick = (seen: number[], count: number) =>
    pickUnseen(posts, seen, count).map(({ id }) => id);

  it("skips seen posts and keeps the order", () => {
    expect(pick([], 2)).toEqual([1, 2]);
    expect(pick([9, 1, 3], 3)).toEqual([2, 4, 5]);
  });

  it("brings back the posts seen longest ago when too few are left", () => {
    expect(pick([4, 2, 1, 3], 3)).toEqual([5, 4, 2]);
    expect(pick([], 9)).toEqual([1, 2, 3, 4, 5]);
  });
});
