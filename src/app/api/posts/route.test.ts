import { beforeEach, describe, expect, it, vi } from "vitest";

import { getFeedPage } from "@/services/posts";

import { GET } from "./route";

vi.mock("@/services/posts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/posts")>()),
  getFeedPage: vi.fn(),
}));

const get = (query: string) =>
  GET(new Request(`http://localhost/api/posts${query}`));

describe("GET /api/posts", () => {
  // Braces: vitest would call a returned mock as a cleanup function.
  beforeEach(() => {
    vi.mocked(getFeedPage).mockReset();
  });

  it("returns a feed page", async () => {
    const page = { posts: [], nextPage: "3" };
    vi.mocked(getFeedPage).mockResolvedValue(page);
    const response = await get("?tab=hot&page=2");
    expect(await response.json()).toEqual(page);
    expect(getFeedPage).toHaveBeenCalledWith("hot", "2");
  });

  it("returns the first page without `page`", async () => {
    vi.mocked(getFeedPage).mockResolvedValue({ posts: [], nextPage: null });
    await get("?tab=new");
    expect(getFeedPage).toHaveBeenCalledWith("new", null);
  });

  it("rejects bad input without calling Danbooru", async () => {
    for (const query of ["", "?tab=top", "?tab=hot&page=b1", "?tab=new&page=x"])
      expect((await get(query)).status).toBe(400);
    expect(getFeedPage).not.toHaveBeenCalled();
  });

  it("answers 502 when Danbooru fails", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    vi.mocked(getFeedPage).mockRejectedValue(new Error("down"));
    expect((await get("?tab=hot")).status).toBe(502);
  });
});
