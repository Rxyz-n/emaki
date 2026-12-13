import { describe, expect, it } from "vitest";

import {
  decodeTag,
  dtextIntro,
  formatDuration,
  pageHref,
  pageItems,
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
