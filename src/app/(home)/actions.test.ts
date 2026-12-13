import { beforeEach, describe, expect, it, vi } from "vitest";

import { saveOptions } from "./actions";

const { cookies, redirect } = vi.hoisted(() => ({
  cookies: { set: vi.fn() },
  redirect: vi.fn(),
}));
vi.mock("next/headers", () => ({ cookies: async () => cookies }));
vi.mock("next/navigation", () => ({
  redirect,
  RedirectType: { replace: "replace" },
}));

const options = {
  rating: "all",
  type: "video",
  layout: "grid",
  paging: "pages",
} as const;

const saved = () =>
  Object.fromEntries(
    cookies.set.mock.calls.map(([name, value]) => [name, value]),
  );

describe("saveOptions", () => {
  beforeEach(() => {
    cookies.set.mockReset();
    redirect.mockReset();
  });

  it("saves each option in its own cookie and stays on the page", async () => {
    await saveOptions(options);
    expect(saved()).toEqual(options);
    expect(redirect).not.toHaveBeenCalled();
  });

  it("falls back to the defaults for unknown values", async () => {
    const unknown = { rating: "x", type: "x", layout: "x", paging: "x" };
    await saveOptions(unknown as never);
    expect(saved()).toEqual({
      rating: "safe",
      type: "all",
      layout: "masonry",
      paging: "infinite",
    });
  });

  it("opens the given page of this site", async () => {
    await saveOptions(options, "/?tab=top&period=week#feed");
    expect(redirect).toHaveBeenCalledWith(
      "/?tab=top&period=week#feed",
      "replace",
    );
  });

  it("never opens another site", async () => {
    for (const href of ["https://evil.test", "//evil.test", "/\\evil.test"])
      await saveOptions(options, href);
    expect(redirect).not.toHaveBeenCalled();
  });
});
