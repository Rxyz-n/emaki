import { beforeEach, expect, it, vi } from "vitest";

import { getMostUsedArtists } from "@/services/artists";
import { getMostUsedTags } from "@/services/tags";

import sitemap from "./sitemap";

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("@/services/artists", () => ({ getMostUsedArtists: vi.fn() }));
vi.mock("@/services/tags", () => ({ getMostUsedTags: vi.fn() }));

beforeEach(() => {
  vi.mocked(getMostUsedTags).mockImplementation(async (category) => [
    { name: category === "copyright" ? "fate/zero" : "saber", postCount: 1 },
  ]);
  vi.mocked(getMostUsedArtists).mockResolvedValue(["m&m_(mickey)"]);
});

it("lists the main pages, then series, characters and artists", async () => {
  expect((await sitemap()).map(({ url }) => url)).toEqual([
    "https://emakii.vercel.app/",
    "https://emakii.vercel.app/posts",
    "https://emakii.vercel.app/tags",
    "https://emakii.vercel.app/artists",
    "https://emakii.vercel.app/tags/fate%2Fzero",
    "https://emakii.vercel.app/tags/saber",
    "https://emakii.vercel.app/artists/m%26m_(mickey)",
  ]);
});

it("fails when a list can't be loaded, so that crawlers keep the old sitemap", async () => {
  vi.mocked(getMostUsedArtists).mockRejectedValue(new Error("429"));
  await expect(sitemap()).rejects.toThrow("429");
});
