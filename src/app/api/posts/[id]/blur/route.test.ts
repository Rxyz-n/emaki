import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getPost, type PostDetails } from "@/services/posts";

import { GET } from "./route";

vi.mock("@/services/posts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/posts")>()),
  getPost: vi.fn(),
}));

const get = (id: string) =>
  GET(new Request(`http://localhost/api/posts/${id}/blur`), {
    params: Promise.resolve({ id }),
  });

describe("GET /api/posts/[id]/blur", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(async () => {
    vi.stubGlobal("fetch", fetchMock);
    vi.mocked(getPost)
      .mockReset()
      .mockResolvedValue({
        width: 2000,
        height: 3000,
        media: { previewUrl: "https://cdn.donmai.us/180x180/7.jpg" },
      } as PostDetails);
    // Black and white stripes, 10px each.
    const stripes = Buffer.from(
      Array.from({ length: 120 * 180 }, (_, i) =>
        Math.floor((i % 120) / 10) % 2 ? 255 : 0,
      ),
    );
    const preview = await sharp(stripes, {
      raw: { width: 120, height: 180, channels: 1 },
    })
      .png()
      .toBuffer();
    fetchMock
      .mockReset()
      .mockResolvedValue(new Response(new Uint8Array(preview)));
  });

  afterEach(() => vi.unstubAllGlobals());

  it("makes an image for link previews that the CDN can keep", async () => {
    const response = await get("7");
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://cdn.donmai.us/180x180/7.jpg",
    );
    expect(response.headers.get("Content-Type")).toBe("image/jpeg");
    expect(response.headers.get("Cache-Control")).toContain("s-maxage=");
  });

  it.each([
    [2000, 3000, 800, 1200],
    [3000, 2000, 1200, 800],
    [100, 100, 1200, 1200],
    [10, 20_000, 1, 1200],
  ])("keeps the shape of a %i × %i post", async (width, height, ...size) => {
    const post = await getPost(7);
    vi.mocked(getPost).mockResolvedValue({ ...post!, width, height });
    const image = sharp(await (await get("7")).arrayBuffer());
    const metadata = await image.metadata();
    expect([metadata.width, metadata.height]).toEqual(size);
  });

  it("leaves no details", async () => {
    const image = sharp(await (await get("7")).arrayBuffer());
    const [channel] = (await image.stats()).channels;
    // The stripes are 127 apart from their average. Blurred, they are one gray.
    expect(channel.stdev).toBeLessThan(25);
  });

  it("rejects a bad id without calling Danbooru", async () => {
    expect((await get("7.json")).status).toBe(400);
    expect(getPost).not.toHaveBeenCalled();
  });

  it.each([null, { media: null } as PostDetails])(
    "answers 404 without an image to blur: %j",
    async (post) => {
      vi.mocked(getPost).mockResolvedValue(post);
      expect((await get("7")).status).toBe(404);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("answers 502, which is not kept, when the image can't be loaded", async () => {
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    fetchMock.mockResolvedValue(new Response("no", { status: 403 }));
    const response = await get("7");
    expect(response.status).toBe(502);
    expect(response.headers.get("Cache-Control")).toBeNull();
  });
});
