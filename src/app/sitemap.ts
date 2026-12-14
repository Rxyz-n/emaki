import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { siteUrl, tagHref } from "@/lib/utils";
import { getMostUsedArtists } from "@/services/artists";
import { getMostUsedTags } from "@/services/tags";

/** Posts are not listed: each tag and artist page links to 40 of them. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Otherwise the build would fail whenever Danbooru can't be reached.
  await connection();
  const [series, characters, artists] = await Promise.all([
    getMostUsedTags("copyright", 1000),
    getMostUsedTags("character", 1000),
    getMostUsedArtists(),
  ]);
  return [
    "/",
    "/posts",
    "/tags",
    "/artists",
    ...[...series, ...characters].map(({ name }) => tagHref(name)),
    ...artists.map((name) => tagHref(name, "artist")),
  ].map((path) => ({ url: siteUrl + path }));
}
