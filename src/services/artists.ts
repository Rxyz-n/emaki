import "server-only";

import { cacheLife } from "next/cache";

import { api } from "./api";

export type Artist = {
  name: string;
  otherNames: string[];
  /** The artist's profiles, one for each site. */
  links: { site: string; url: string }[];
  /** Danbooru then hides nearly all of their posts. */
  isBanned: boolean;
};

// In the order they are shown. Danbooru often has several links to one account, so each of these matches only the profile.
const profileUrls: [site: string, url: RegExp][] = [
  ["Pixiv", /^https:\/\/www\.pixiv\.net\/users\/\d+$/],
  ["X", /^https:\/\/x\.com\/[^/?]+$/],
  ["Fanbox", /^https:\/\/(?!www\.)[^./]+\.fanbox\.cc$/],
  ["Skeb", /^https:\/\/skeb\.jp\/@[^/?]+$/],
  ["Bluesky", /^https:\/\/bsky\.app\/profile\/(?!did:)[^/?]+$/],
  ["Instagram", /^https:\/\/www\.instagram\.com\/[^/?]+\/?$/],
  ["YouTube", /^https:\/\/www\.youtube\.com\/(?:@|channel\/)[^/?]+$/],
  ["Bilibili", /^https:\/\/space\.bilibili\.com\/\d+$/],
  ["Weibo", /^https:\/\/www\.weibo\.com\/u\/\d+$/],
  ["Tumblr", /^https:\/\/(?!www\.)[^./]+\.tumblr\.com$/],
  ["DeviantArt", /^https:\/\/www\.deviantart\.com\/[^/?]+$/],
  ["ArtStation", /^https:\/\/www\.artstation\.com\/[^/?]+$/],
  ["Patreon", /^https:\/\/www\.patreon\.com\/[^/?]+$/],
  ["Lofter", /^https:\/\/(?!www\.)[^./]+\.lofter\.com$/],
  ["Rednote", /^https:\/\/www\.xiaohongshu\.com\/user\/profile\/[^/?]+$/],
  ["Postype", /^https:\/\/www\.postype\.com\/(?:profile\/)?@[^/?]+$/],
  ["Niconico", /^https:\/\/www\.nicovideo\.jp\/user\/\d+$/],
];

const email = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

type ApiArtist = {
  name: string;
  other_names: string[];
  urls: { url: string; is_active: boolean }[];
  is_banned: boolean;
  is_deleted: boolean;
};

// Danbooru sends `urls` only when asked for.
const artistFields = "name,other_names,urls,is_banned,is_deleted";

function toArtist(artist: ApiArtist): Artist {
  const urls = artist.urls
    .filter((link) => link.is_active)
    .map((link) => link.url);
  return {
    name: artist.name,
    otherNames: artist.other_names.filter((other) => !email.test(other)),
    links: profileUrls.flatMap(([site, pattern]) => {
      const url = urls.find((url) => pattern.test(url));
      return url ? [{ site, url }] : [];
    }),
    isBanned: artist.is_banned,
  };
}

/** Null if there is no such artist, or this is an old name of one. */
export async function getArtist(name: string): Promise<Artist | null> {
  "use cache";
  cacheLife("hours");

  const [artist] = await api<ApiArtist[]>(
    "/artists.json",
    new URLSearchParams({ "search[name]": name, only: artistFields }),
  );
  return artist && !artist.is_deleted ? toArtist(artist) : null;
}

/** Like `getArtist`, for many artists at once, in any order. `postCount` is in every rating. */
export async function getArtists(
  names: string[],
): Promise<(Artist & { postCount: number })[]> {
  "use cache";
  cacheLife("hours");

  const artists = await api<(ApiArtist & { tag: { post_count: number } })[]>(
    "/artists.json",
    new URLSearchParams({
      "search[name_comma]": names.join(","),
      only: `${artistFields},tag[post_count]`,
      limit: `${names.length}`,
    }),
  );
  return artists
    .filter((artist) => !artist.is_deleted)
    .map((artist) => ({
      ...toArtist(artist),
      postCount: artist.tag.post_count,
    }));
}

/** The names of the 1000 artists with the most posts. Not banned ones, whose pages are nearly empty. */
export async function getMostUsedArtists(): Promise<string[]> {
  "use cache";
  cacheLife("days");

  const artists = await api<{ name: string }[]>(
    "/artists.json",
    new URLSearchParams({
      "search[order]": "post_count",
      "search[is_banned]": "false",
      "search[is_deleted]": "false",
      only: "name",
      limit: "1000",
    }),
  );
  // An error is not cached, unlike an empty list, which would leave them out of the sitemap for a day.
  if (artists.length === 0) throw new Error("Danbooru sent no artists");
  return artists.map(({ name }) => name);
}
