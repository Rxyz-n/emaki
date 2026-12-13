import { beforeEach, describe, expect, it, vi } from "vitest";

import { getTagSuggestions } from "@/services/tags";

import { GET } from "./route";

vi.mock("@/services/tags", () => ({ getTagSuggestions: vi.fn() }));

const get = (query: string) =>
  GET(new Request(`http://localhost/api/tags${query}`));

describe("GET /api/tags", () => {
  // Braces: vitest would call a returned mock as a cleanup function.
  beforeEach(() => {
    vi.mocked(getTagSuggestions).mockReset();
  });

  it("returns suggestions, with one cache entry for the same text", async () => {
    const tags = [
      { name: "blue_archive", category: "copyright" as const, postCount: 1 },
    ];
    vi.mocked(getTagSuggestions).mockResolvedValue(tags);
    const response = await get("?q=%20Blue%20Arch%20");
    expect(await response.json()).toEqual(tags);
    expect(getTagSuggestions).toHaveBeenCalledWith("blue arch");
  });

  it("rejects empty and very long text without calling Danbooru", async () => {
    for (const query of ["", "?q=", "?q=%20", `?q=${"a".repeat(171)}`])
      expect((await get(query)).status).toBe(400);
    expect(getTagSuggestions).not.toHaveBeenCalled();
  });

  it("answers 502 when Danbooru fails", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    vi.mocked(getTagSuggestions).mockRejectedValue(new Error("down"));
    expect((await get("?q=miku")).status).toBe(502);
  });
});
