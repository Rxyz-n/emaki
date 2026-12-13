import { beforeEach, describe, expect, it, vi } from "vitest";

import { getPost, getSimilarPosts, type PostDetails } from "@/services/posts";

import { GET } from "./route";

vi.mock("@/services/posts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/posts")>()),
  getPost: vi.fn(),
  getSimilarPosts: vi.fn(),
}));

const get = (id: string, query = "") =>
  GET(new Request(`http://localhost/api/posts/${id}/similar${query}`), {
    params: Promise.resolve({ id }),
  });

describe("GET /api/posts/[id]/similar", () => {
  const post = { id: 7 } as PostDetails;

  beforeEach(() => {
    vi.mocked(getPost).mockReset().mockResolvedValue(post);
    vi.mocked(getSimilarPosts).mockReset().mockResolvedValue([]);
  });

  it("returns the similar posts in the rating", async () => {
    const response = await get("7", "?rating=nsfw");
    expect(await response.json()).toEqual([]);
    expect(getPost).toHaveBeenCalledWith(7);
    expect(getSimilarPosts).toHaveBeenCalledWith(post, "nsfw");
  });

  it("stays on safe posts when the rating is unknown", async () => {
    await get("7", "?rating=x");
    expect(getSimilarPosts).toHaveBeenCalledWith(post, "safe");
  });

  it("rejects a bad id without calling Danbooru", async () => {
    expect((await get("7.json")).status).toBe(400);
    expect(getPost).not.toHaveBeenCalled();
  });

  it("answers 404 for a post that does not exist", async () => {
    vi.mocked(getPost).mockResolvedValue(null);
    expect((await get("7")).status).toBe(404);
  });

  it("answers 502 when Danbooru fails", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    vi.mocked(getSimilarPosts).mockRejectedValue(new Error("down"));
    expect((await get("7")).status).toBe(502);
  });
});
