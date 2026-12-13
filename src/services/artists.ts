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

/** Null if there is no such artist, or this is an old name of one. */
export async function getArtist(name: string): Promise<Artist | null> {
  "use cache";
  cacheLife("hours");

  const [artist] = await api<
    {
      name: string;
      other_names: string[];
      urls: { url: string; is_active: boolean }[];
      is_banned: boolean;
      is_deleted: boolean;
    }[]
  >(
    "/artists.json",
    new URLSearchParams({
      "search[name]": name,
      // Danbooru sends `urls` only when asked for.
      only: "name,other_names,urls,is_banned,is_deleted",
    }),
  );
  if (!artist || artist.is_deleted) return null;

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
