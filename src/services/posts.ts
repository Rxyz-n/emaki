import "server-only";

import { cacheLife } from "next/cache";

import type { FeedPaging, PostFilter, Rating } from "@/lib/advanced-config";

import { api, ApiError, lastFullDay, ratingTags } from "./api";
import { getPostCounts } from "./tags";

export const feedTabs = [
  "hot",
  "new",
  "top-day",
  "top-week",
  "top-month",
  "top-all",
] as const;
export type FeedTab = (typeof feedTabs)[number];

/** `tag`: only posts with this tag. Check it with `isTag` first. */
export type PostQuery = PostFilter & { tag?: string };

export type Post = {
  id: number;
  imageUrl: string;
  previewUrl: string;
  width: number;
  height: number;
  copyright: string;
  /** All names as one text, or "Unknown artist". */
  artist: string;
  artists: string[];
  isVideo: boolean;
  /** In seconds. Only for posts that move. */
  duration: number | null;
  /** Has a parent or child post, such as another page or version of the same work. */
  hasRelated: boolean;
  /** Over 3 times as tall as wide, such as a webtoon. Cards show only the top. */
  isTall: boolean;
};

export type FeedPage = { posts: Post[]; nextPage: string | null };

type ApiPost = {
  id: number;
  image_width: number;
  image_height: number;
  file_ext: string;
  file_url?: string;
  tag_string_artist: string;
  tag_string_copyright: string;
  parent_id: number | null;
  has_visible_children: boolean;
  is_deleted: boolean;
  rating: keyof typeof ratingNames;
  media_asset: {
    duration: number | null;
    variants?: { type: string; url: string }[];
  };
};

const ratingNames = {
  g: "General",
  s: "Sensitive",
  q: "Questionable",
  e: "Explicit",
};

const tagGroups = [
  "artist",
  "copyright",
  "character",
  "general",
  "meta",
] as const;
export type TagGroup = (typeof tagGroups)[number];

type ApiPostDetails = ApiPost & {
  created_at: string;
  score: number;
  fav_count: number;
  source: string;
  pixiv_id: number | null;
  file_size: number;
  is_banned: boolean;
  is_pending: boolean;
  is_flagged: boolean;
  artist_commentary: {
    original_title: string;
    original_description: string;
  } | null;
} & Record<`tag_string_${TagGroup}`, string>;

/** Ugoira are Pixiv's animations without sound. They play like a GIF, but are a video file. */
export type PostMedia = {
  type: "image" | "video" | "ugoira";
  /** What to show first. For large still images it is 850px wide. */
  url: string;
  originalUrl: string;
  previewUrl: string;
  /** A still image of it. */
  posterUrl: string;
};

/** A small image in the row of related posts. */
export type RelatedPost = Pick<Post, "id" | "copyright" | "artist"> & {
  /** Null if the post is banned. */
  thumbnailUrl: string | null;
};

export type PostDetails = RelatedPost & {
  width: number;
  height: number;
  parentId: number | null;
  hasChildren: boolean;
  /** Null if the post is banned. */
  media: PostMedia | null;
  date: string;
  score: number;
  favorites: number;
  fileType: string;
  /** In bytes. */
  fileSize: number;
  rating: (typeof ratingNames)[keyof typeof ratingNames];
  status: "Active" | "Pending" | "Flagged" | "Deleted" | "Banned";
  source: string;
  pixivId: number | null;
  tags: Record<TagGroup, string[]>;
  /** What the artist wrote, in DText. */
  commentary: { title: string; description: string } | null;
};

/** `days` full days, ending yesterday. Danbooru includes both ends of a range. */
function topTags(days: number) {
  const lastDay = lastFullDay();
  if (days === 1) return `order:score date:${lastDay}`;
  const firstDay = new Date(lastDay);
  firstDay.setUTCDate(firstDay.getUTCDate() - days + 1);
  return `order:score date:${firstDay.toISOString().slice(0, 10)}..${lastDay}`;
}

const feedTags: Record<FeedTab, () => string> = {
  hot: () => "order:rank",
  new: () => "",
  "top-day": () => topTags(1),
  "top-week": () => topTags(7),
  "top-month": () => topTags(30),
  "top-all": () => "order:score",
};

// Like `ratingTags`, for posts that are already here.
const ratingLetters = { all: "gsqe", safe: "g", nsfw: "qe" };

// GIFs and other animations count as images. Video is what needs a player.
const typeTags = {
  all: "",
  image: "-filetype:mp4,webm",
  video: "filetype:mp4,webm",
};

const pageSize = 40;
// Danbooru answers with an error after this page.
const maxPage = 1000;

/** Danbooru times out sorting all posts of a bigger tag by score, such as `white_background`. */
export const maxSortedPosts = 1_000_000;

// Danbooru drops `order:` when given a `b<id>` cursor, so only New can use one.
// Infinite scroll needs it there: new posts would shift numbered pages.
const pageNumber = /^(?:[1-9]\d{0,2}|1000)$/;
const idCursor = /^b\d{1,10}$/;

export function isFeedPageParam(tab: FeedTab, page: string) {
  return pageNumber.test(page) || (tab === "new" && idCursor.test(page));
}

/** The page in the URL, or 1 if it is not valid. Infinite scroll has no pages, so it ignores the URL. */
export function parsePage(
  paging: FeedPaging,
  value: unknown,
): number | undefined {
  if (paging === "infinite") return undefined;
  return typeof value === "string" && pageNumber.test(value)
    ? Number(value)
    : 1;
}

/** False for anything but a single search term: a tag like `rating:e or` would undo the rating filter. */
export function isTag(tag: string) {
  return /^\S+$/.test(tag);
}

/** False for anything else, which would change the path of the API request. */
export function isPostId(id: string) {
  return /^[1-9]\d{0,9}$/.test(id);
}

function copyrightName(post: ApiPost) {
  return post.tag_string_copyright.split(" ")[0].replaceAll("_", " ");
}

function artistNames(post: ApiPost) {
  return post.tag_string_artist.replaceAll(" ", ", ") || "Unknown artist";
}

function hasRelated(post: ApiPost) {
  // Not has_children: it stays true when every child is deleted.
  return post.parent_id !== null || post.has_visible_children;
}

function isVideo(post: ApiPost) {
  return post.file_ext === "mp4" || post.file_ext === "webm";
}

function toPost(post: ApiPost): Post[] {
  const { variants } = post.media_asset;
  const image = variants?.find((variant) => variant.type === "720x720");
  const preview = variants?.find((variant) => variant.type === "180x180");
  // Hidden posts have no file_url.
  if (!post.file_url || !image || !preview) return [];
  const ratio = post.image_height / post.image_width;
  // 720x720 limits the height, so a tall image can be narrower there than a card, and look blurry.
  // Posts that move keep it: their larger files are not images.
  const wideImage =
    ratio > 2.5 && post.media_asset.duration === null
      ? (variants?.find((variant) => variant.type === "sample") ??
        variants?.find((variant) => variant.type === "original"))
      : undefined;
  return [
    {
      id: post.id,
      imageUrl: (wideImage ?? image).url,
      previewUrl: preview.url,
      width: post.image_width,
      height: post.image_height,
      copyright: copyrightName(post),
      artist: artistNames(post),
      artists: post.tag_string_artist.split(" ").filter(Boolean),
      isVideo: isVideo(post),
      duration: post.media_asset.duration,
      hasRelated: hasRelated(post),
      isTall: ratio > 3,
    },
  ];
}

function searchTags(tab: FeedTab, { rating, type, tag }: PostQuery) {
  return [tag, feedTags[tab](), ratingTags[rating], typeTags[type]]
    .filter(Boolean)
    .join(" ");
}

/** `page`: a page number, the previous page's `nextPage`, or null for the first page. */
export async function getFeedPage(
  tab: FeedTab,
  page: string | null,
  query: PostQuery,
): Promise<FeedPage> {
  "use cache";
  cacheLife("minutes");

  const params = new URLSearchParams({
    tags: searchTags(tab, query),
    limit: `${pageSize}`,
  });
  if (page) params.set("page", page);
  const posts = await api<ApiPost[]>("/posts.json", params);

  const last = posts.at(-1);
  const nextPage = tab === "new" ? `b${last?.id}` : `${Number(page ?? 1) + 1}`;
  const isLastPage = !last || (tab !== "new" && Number(page) >= maxPage);
  return {
    posts: posts.flatMap(toPost),
    nextPage: isLastPage ? null : nextPage,
  };
}

async function getSafeImages(tab: FeedTab, tag?: string) {
  "use cache";
  // Longer than the list, because static pages are made again whenever this ends.
  cacheLife("days");

  // What the pages load by default, so this is rarely another request.
  const query = { rating: "safe", type: "all", tag } as const;
  const { posts } = await getFeedPage(tab, null, query);
  return posts.slice(0, 3).map((post) => post.imageUrl);
}

/** For link previews: one of the first 3 images of the list. Always Safe, because anyone in a chat can see it. Missing if there is none, or it can't be loaded. */
export async function getPreviewImage(
  tab: FeedTab,
  { tag, index = 0 }: { tag?: string; index?: 0 | 1 | 2 } = {},
): Promise<string | undefined> {
  // Not worth an error: the preview still has its text.
  const images = await getSafeImages(tab, tag).catch(() => []);
  return images[index];
}

export type Banner = {
  /** What to show first. */
  url: string;
  /** Null if `url` should stay: the original is very large, or not a still image. */
  originalUrl: string | null;
  width: number;
  height: number;
};

/** The image for the top of an artist's page: the first post of the Top tab, of any type. Null if there is none. */
export async function getBanner(
  artist: string,
  rating: Rating,
): Promise<Banner | null> {
  "use cache";
  cacheLife("hours");

  const posts = await api<(ApiPost & Pick<ApiPostDetails, "file_size">)[]>(
    "/posts.json",
    new URLSearchParams({
      tags: searchTags("top-all", { rating, type: "all", tag: artist }),
      limit: `${pageSize}`,
    }),
  );
  for (const post of posts) {
    const [card] = toPost(post);
    if (!card || !post.file_url) continue;
    const { width, height, imageUrl, duration } = card;
    if (duration !== null)
      return { url: imageUrl, originalUrl: null, width, height };
    const sample = post.media_asset.variants?.find(
      (variant) => variant.type === "sample",
    );
    return {
      url: sample?.url ?? post.file_url,
      originalUrl: post.file_size < 10_000_000 ? post.file_url : null,
      width,
      height,
    };
  }
  return null;
}

/** The number of the last page, at least 1. */
export async function getLastPage(
  tab: FeedTab,
  query: PostQuery,
): Promise<number> {
  "use cache";
  cacheLife("hours");

  const { counts } = await api<{ counts: { posts: number | null } }>(
    "/counts/posts.json",
    new URLSearchParams({ tags: searchTags(tab, query) }),
  );
  // Danbooru gives up counting searches with very many posts, such as `1girl`.
  if (counts.posts === null) return maxPage;
  return Math.min(Math.max(Math.ceil(counts.posts / pageSize), 1), maxPage);
}

/** The 10 best posts of the last full day. */
export async function getDailyRanking(rating: Rating): Promise<Post[]> {
  "use cache";
  cacheLife("hours");

  const params = new URLSearchParams({
    tags: ["order:score", ratingTags[rating], `date:${lastFullDay()}`]
      .filter(Boolean)
      .join(" "),
    limit: "10",
  });
  const posts = (await api<ApiPost[]>("/posts.json", params)).flatMap(toPost);
  // An error is not cached, unlike an empty list, which would leave the ranking blank for an hour.
  if (posts.length === 0) throw new Error("Danbooru sent no posts");
  return posts;
}

function toRelated(post: ApiPost): RelatedPost {
  const thumbnail = post.media_asset.variants?.find(
    (variant) => variant.type === "360x360",
  );
  return {
    id: post.id,
    copyright: copyrightName(post),
    artist: artistNames(post),
    thumbnailUrl: (post.file_url && thumbnail?.url) ?? null,
  };
}

export type HotArtist = { name: string; imageUrl: string; previewUrl: string };

/** The artists of the first 200 posts on Hot, each with their first post there. */
export async function getHotArtists(rating: Rating): Promise<HotArtist[]> {
  "use cache";
  cacheLife("hours");

  const posts = await api<ApiPost[]>(
    "/posts.json",
    new URLSearchParams({
      tags: searchTags("hot", { rating, type: "all" }),
      limit: "200",
      only: [
        "id,image_width,image_height,file_ext,file_url,media_asset",
        "parent_id,has_visible_children",
        "tag_string_artist,tag_string_copyright",
      ].join(","),
    }),
  );
  const artists = new Map<string, HotArtist>();
  for (const post of posts) {
    const [card] = toPost(post);
    const { thumbnailUrl } = toRelated(post);
    // A post by several artists counts only for the first one.
    const name = card?.artists[0];
    if (!name || !thumbnailUrl || artists.has(name)) continue;
    artists.set(name, {
      name,
      imageUrl: thumbnailUrl,
      previewUrl: card.previewUrl,
    });
  }
  // An error is not cached, unlike an empty list, which would leave the page blank for an hour.
  if (artists.size === 0) throw new Error("Danbooru sent no artists");
  return [...artists.values()];
}

function toMedia(post: ApiPost): PostMedia | null {
  const urlOf = (type: string) =>
    post.media_asset.variants?.find((variant) => variant.type === type)?.url;
  const originalUrl = post.file_url;
  const previewUrl = urlOf("180x180");
  const posterUrl = urlOf("720x720");
  // Flash files have no still images.
  if (!originalUrl || !previewUrl || !posterUrl) return null;
  const files = { originalUrl, previewUrl, posterUrl };

  if (isVideo(post)) return { ...files, type: "video", url: originalUrl };
  const sampleUrl = urlOf("sample");
  if (post.file_ext === "zip")
    return sampleUrl ? { ...files, type: "ugoira", url: sampleUrl } : null;
  // The smaller files of an image that moves are stills.
  const moves = post.media_asset.duration !== null;
  return {
    ...files,
    type: "image",
    url: moves ? originalUrl : (sampleUrl ?? originalUrl),
  };
}

function toStatus(post: ApiPostDetails): PostDetails["status"] {
  if (post.is_banned) return "Banned";
  if (post.is_deleted) return "Deleted";
  if (post.is_flagged) return "Flagged";
  return post.is_pending ? "Pending" : "Active";
}

/** Null if there is no such post, or nothing to show: Danbooru hides some files from guests. Check the id with `isPostId` first. */
export async function getPost(id: number): Promise<PostDetails | null> {
  "use cache";
  cacheLife("minutes");

  const post = await api<ApiPostDetails>(
    `/posts/${id}.json`,
    new URLSearchParams({
      only: [
        "id,created_at,score,fav_count,rating,source,pixiv_id",
        "image_width,image_height,file_ext,file_size,file_url,media_asset",
        "is_banned,is_deleted,is_pending,is_flagged",
        "parent_id,has_visible_children,artist_commentary",
        ...tagGroups.map((group) => `tag_string_${group}`),
      ].join(","),
    }),
  ).catch((error) => {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  });
  if (!post) return null;
  const media = post.is_banned ? null : toMedia(post);
  if (!media && !post.is_banned) return null;

  const tagsOf = (group: TagGroup) =>
    post[`tag_string_${group}`].split(" ").filter(Boolean);
  const { original_title: title = "", original_description: description = "" } =
    post.artist_commentary ?? {};
  return {
    ...toRelated(post),
    width: post.image_width,
    height: post.image_height,
    parentId: post.parent_id,
    hasChildren: post.has_visible_children,
    media,
    // Danbooru's days follow New York time.
    date: new Date(post.created_at).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "America/New_York",
    }),
    score: post.score,
    favorites: post.fav_count,
    fileType: post.file_ext === "zip" ? "Ugoira" : post.file_ext.toUpperCase(),
    fileSize: post.file_size,
    rating: ratingNames[post.rating],
    status: toStatus(post),
    source: post.source,
    pixivId: post.pixiv_id,
    tags: {
      artist: tagsOf("artist"),
      copyright: tagsOf("copyright"),
      character: tagsOf("character"),
      general: tagsOf("general"),
      meta: tagsOf("meta"),
    },
    commentary:
      title.trim() || description.trim() ? { title, description } : null,
  };
}

/** A post and its children. Not filtered: a post that is left out can still link the others. */
async function getFamily(parentId: number) {
  "use cache";
  cacheLife("minutes");

  const posts = await api<ApiPost[]>(
    "/posts.json",
    // Finds the parent too.
    new URLSearchParams({ tags: `parent:${parentId}`, limit: "200" }),
  );
  return posts.map((post) => ({
    ...toRelated(post),
    parentId: post.parent_id,
    hasChildren: post.has_visible_children,
    isDeleted: post.is_deleted,
    rating: post.rating,
  }));
}

// Danbooru finds only one level at a time. Families rarely need more than 4 requests.
const maxFamilyRequests = 10;

/** All posts linked as parent and child, over every level: the top one, then the others from old to new. Always has the post itself, and is empty if that is the only one. */
export async function getRelatedPosts(
  post: PostDetails,
  rating: Rating,
): Promise<RelatedPost[]> {
  type Links = Pick<PostDetails, "id" | "parentId" | "hasChildren">;
  const asked = new Set<number>();
  const nextIds = (posts: Links[]) => {
    const ids = posts.flatMap(({ id, parentId, hasChildren }) => [
      ...(parentId !== null ? [parentId] : []),
      ...(hasChildren ? [id] : []),
    ]);
    return [...new Set(ids)]
      .filter((id) => !asked.has(id))
      .slice(0, maxFamilyRequests - asked.size);
  };

  const others = new Map<number, RelatedPost & Links>();
  let ids = nextIds([post]);
  while (ids.length) {
    ids.forEach((id) => asked.add(id));
    const found = (await Promise.all(ids.map(getFamily))).flat();
    for (const related of found) {
      if (
        related.id !== post.id &&
        related.thumbnailUrl &&
        !related.isDeleted &&
        ratingLetters[rating].includes(related.rating)
      )
        others.set(related.id, related);
    }
    ids = nextIds(found);
  }
  if (!others.size) return [];

  // Only the top one has no parent.
  const order = ({ id, parentId }: Links) => (parentId === null ? 0 : id);
  return [...others.values(), post]
    .toSorted((a, b) => order(a) - order(b))
    .map(({ id, copyright, artist, thumbnailUrl }) => ({
      id,
      copyright,
      artist,
      thumbnailUrl,
    }));
}

/** A post that "More like this" can show. */
type Candidate = {
  post: Post;
  tags: string[];
  parentId: number | null;
};

/** The best posts with this tag. */
async function getCandidates(
  tag: string,
  rating: Rating,
  limit: number,
): Promise<Candidate[]> {
  "use cache";
  cacheLife("hours");

  const posts = await api<
    (ApiPost &
      Pick<ApiPostDetails, "tag_string_character" | "tag_string_general">)[]
  >(
    "/posts.json",
    new URLSearchParams({
      tags: searchTags("top-all", { rating, type: "all", tag }),
      limit: `${limit}`,
      only: [
        "id,image_width,image_height,file_ext,file_url,media_asset",
        "parent_id,has_visible_children,tag_string_copyright",
        "tag_string_artist,tag_string_character,tag_string_general",
      ].join(","),
    }),
  );
  return posts.flatMap((post) =>
    toPost(post).map((card) => ({
      post: card,
      tags: [
        post.tag_string_artist,
        post.tag_string_character,
        post.tag_string_general,
      ].flatMap((names) => names.split(" ").filter(Boolean)),
      parentId: post.parent_id,
    })),
  );
}

/** The one to search for, when a post has several characters. */
async function mainCharacter(names: string[]) {
  if (names.length === 1) return names[0];
  const rarestFirst = (await getPostCounts(names)).toSorted(
    (a, b) => a.postCount - b.postCount,
  );
  // Rarer ones are mostly outfits, and common ones can be anyone, such as `trainer_(umamusume)`.
  const main =
    rarestFirst.find(({ postCount }) => postCount >= 1000) ??
    rarestFirst.at(-1);
  return main?.name ?? names[0];
}

const sum = (numbers: number[]) =>
  numbers.reduce((total, number) => total + number, 0);

/** The best posts of the character. Tags are rare if few of these posts have them. */
async function findByCharacter(names: string[], rating: Rating) {
  const candidates = await getCandidates(
    await mainCharacter(names),
    rating,
    200,
  );
  const uses = new Map<string, number>();
  for (const { tags } of candidates)
    for (const tag of tags) uses.set(tag, (uses.get(tag) ?? 0) + 1);
  const weight = (tag: string) =>
    Math.log(candidates.length / uses.get(tag)!) ** 2;

  const similarity = (shared: string[], tags: string[]) =>
    sum(shared.map(weight)) /
    // Otherwise posts with very many tags would always win.
    Math.sqrt(sum(tags.map(weight)) || 1);
  return { candidates, similarity };
}

// About as many as Danbooru has.
const allPosts = 12_000_000;

/** The best posts of 3 rare tags. Tags are rare if few posts on Danbooru have them: each of the 3 is common among these posts, but says the most. */
async function findByTags(names: string[], rating: Rating) {
  const counts = names.length ? await getPostCounts(names) : [];
  const rareTags = counts
    .filter(
      // Rarer ones are mostly a small thing in the image.
      ({ postCount }) => postCount >= 10_000 && postCount <= maxSortedPosts,
    )
    .toSorted((a, b) => a.postCount - b.postCount)
    .slice(0, 3);
  const found = await Promise.all(
    rareTags.map(({ name }) => getCandidates(name, rating, 100)),
  );
  // A post can have more than one of the tags.
  const byId = new Map(
    found.flat().map((candidate) => [candidate.post.id, candidate]),
  );

  const weights = new Map(
    counts.map(({ name, postCount }) => [
      name,
      Math.log(allPosts / Math.max(postCount, 1)) ** 2,
    ]),
  );
  const similarity = (shared: string[], tags: string[]) =>
    sum(shared.map((tag) => weights.get(tag) ?? 0)) /
    Math.sqrt(tags.length || 1);
  return { candidates: [...byId.values()], similarity };
}

/** Keeps the first post of each family. */
function onePerFamily(candidates: Candidate[]) {
  const parentOf = new Map(
    candidates.map(({ post, parentId }) => [post.id, parentId]),
  );
  const topOf = (id: number) => {
    // The limit is for families that go around in a circle.
    for (let level = 0; level < maxFamilyRequests; level++) {
      const parentId = parentOf.get(id);
      if (!parentId) break;
      id = parentId;
    }
    return id;
  };
  const families = new Set<number>();
  return candidates.filter(({ post }) => {
    const top = topOf(post.id);
    if (families.has(top)) return false;
    families.add(top);
    return true;
  });
}

/** Posts with the same character or, without one, with the same rare tags. The most similar come first. */
export async function getSimilarPosts(
  post: PostDetails,
  rating: Rating,
): Promise<Post[]> {
  const { artist, character, general } = post.tags;
  const [{ candidates, similarity }, related] = await Promise.all([
    character.length
      ? findByCharacter(character, rating)
      : findByTags(general, rating),
    getRelatedPosts(post, rating),
  ]);

  const ownTags = new Set([...artist, ...character, ...general]);
  const shownAbove = new Set([post.id, ...related.map(({ id }) => id)]);
  return onePerFamily(candidates)
    .filter((candidate) => !shownAbove.has(candidate.post.id))
    .map(({ post, tags }) => ({
      post,
      score: similarity(
        tags.filter((tag) => ownTags.has(tag)),
        tags,
      ),
    }))
    .toSorted((a, b) => b.score - a.score)
    .map(({ post }) => post);
}
