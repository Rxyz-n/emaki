// Sample data for trending tags and Top, copied from prototype/home-sakura.html. Replace with Danbooru data.
import type { Post } from "@/services/posts";

type SamplePost = Omit<Post, "previewUrl">;

export type RankedPost = Omit<SamplePost, "width" | "height">;

export type TrendingTag = { name: string; category: "general" | "copyright" };

export const trendingTags: TrendingTag[] = [
  { name: "scenery", category: "general" },
  { name: "original", category: "copyright" },
  { name: "cat", category: "general" },
  { name: "blue_sky", category: "general" },
  { name: "cherry_blossoms", category: "general" },
  { name: "night", category: "general" },
  { name: "city", category: "general" },
  { name: "flower", category: "general" },
];

export const rankedPosts: RankedPost[] = [
  {
    id: 12740308,
    imageUrl:
      "https://cdn.donmai.us/720x720/4e/2e/4e2e7daf4dd3a6d355c5757e3765cc21.webp",
    copyright: "pukey goddess shot trick",
    artist: "xiaoyan_(luciel70742)",
  },
  {
    id: 12738986,
    imageUrl:
      "https://cdn.donmai.us/720x720/18/8f/188f5aa8ea30c6dbdc11fd03b5fd1dea.webp",
    copyright: "grand blue",
    artist: "galfun02",
  },
  {
    id: 12741352,
    imageUrl:
      "https://cdn.donmai.us/720x720/ad/9d/ad9d866cb77d3c4bc506e7b226cb1123.webp",
    copyright: "pukey goddess shot trick",
    artist: "mangpum_(taro109210)",
  },
  {
    id: 12744227,
    imageUrl:
      "https://cdn.donmai.us/720x720/12/2d/122d03043f7244519154f4769f327f59.webp",
    copyright: "pukey goddess shot trick",
    artist: "hiru315",
  },
  {
    id: 12740421,
    imageUrl:
      "https://cdn.donmai.us/720x720/94/01/9401de880699d5c380441a17793a095f.webp",
    copyright: "fate/grand order",
    artist: "izanaware_game",
  },
  {
    id: 12738812,
    imageUrl:
      "https://cdn.donmai.us/720x720/a5/df/a5df08e4edae1da3ff9fe4bd4e3f79b5.webp",
    copyright: "pukey goddess shot trick",
    artist: "ni7nia7",
  },
];

export const feedPosts: SamplePost[] = [
  {
    id: 12746061,
    imageUrl:
      "https://cdn.donmai.us/720x720/fe/13/fe136105e9a0a171ef94f2c3d300149b.webp",
    width: 1571,
    height: 2398,
    copyright: "genshin impact",
    artist: "myao_(o3o333)",
  },
  {
    id: 12744343,
    imageUrl:
      "https://cdn.donmai.us/720x720/d5/bd/d5bd02d8ebec558df59ac6fe34cd2645.webp",
    width: 2048,
    height: 1536,
    copyright: "umamusume",
    artist: "the_freakin_yui",
  },
  {
    id: 12744954,
    imageUrl:
      "https://cdn.donmai.us/720x720/0f/8d/0f8db556c11eced5ea346a78b4ced2a8.webp",
    width: 2480,
    height: 3508,
    copyright: "fate/grand order",
    artist: "laburnu",
  },
  {
    id: 12745072,
    imageUrl:
      "https://cdn.donmai.us/720x720/42/ae/42ae70161e0e13a0e86cb2b45c5438b4.webp",
    width: 1892,
    height: 2000,
    copyright: "real life",
    artist: "paratysu",
  },
  {
    id: 12743927,
    imageUrl:
      "https://cdn.donmai.us/720x720/a4/36/a436ab9570cf58da8293070607b3102f.webp",
    width: 5016,
    height: 3541,
    copyright: "honkai: star rail",
    artist: "memeiradesuyo",
  },
  {
    id: 12745627,
    imageUrl:
      "https://cdn.donmai.us/720x720/58/4d/584df9179ab816215cbfe19d9ab953a9.webp",
    width: 2092,
    height: 3113,
    copyright: "original",
    artist: "shaiziji",
  },
  {
    id: 12745852,
    imageUrl:
      "https://cdn.donmai.us/720x720/52/8a/528abce0bce36453f1a98a4f77cd6c75.webp",
    width: 2183,
    height: 2823,
    copyright: "pukey goddess shot trick",
    artist: "tanghulu_(bbbb1123112)",
  },
  {
    id: 12743365,
    imageUrl:
      "https://cdn.donmai.us/720x720/7b/90/7b90c53d93038beada6145c4870dbdf0.webp",
    width: 1951,
    height: 3648,
    copyright: "arknights",
    artist: "nekomatamago",
  },
  {
    id: 12745271,
    imageUrl:
      "https://cdn.donmai.us/720x720/e2/18/e2183a7683bda938f8ce3da02344cf25.webp",
    width: 1631,
    height: 868,
    copyright: "touhou",
    artist: "hailuo922",
  },
  {
    id: 12745229,
    imageUrl:
      "https://cdn.donmai.us/720x720/1c/82/1c82d0b4f67c32bd42f2ead3a9969928.webp",
    width: 1920,
    height: 2400,
    copyright: "umamusume",
    artist: "makotan_art",
  },
  {
    id: 12744967,
    imageUrl:
      "https://cdn.donmai.us/720x720/03/77/0377520a88ec687887a4f93ff45a921b.webp",
    width: 864,
    height: 1080,
    copyright: "resident evil",
    artist: "moshimoshibe",
  },
  {
    id: 12744877,
    imageUrl:
      "https://cdn.donmai.us/720x720/67/f4/67f465970ee37d363d782ab05de74b61.webp",
    width: 2347,
    height: 2806,
    copyright: "zenless zone zero",
    artist: "spooky_boose",
  },
  {
    id: 12744322,
    imageUrl:
      "https://cdn.donmai.us/720x720/b4/31/b431af18497c31b58eafb597bf1ec81f.webp",
    width: 1892,
    height: 1428,
    copyright: "honkai: star rail",
    artist: "emne",
  },
  {
    id: 12745090,
    imageUrl:
      "https://cdn.donmai.us/720x720/71/f0/71f05a5e11936ec0229c2bff7072abfa.webp",
    width: 2551,
    height: 3608,
    copyright: "honkai: star rail",
    artist: "kcmc_story",
  },
  {
    id: 12745886,
    imageUrl:
      "https://cdn.donmai.us/720x720/b9/ff/b9ff2f0340ca1a2bff0680e37ea41a9d.webp",
    width: 1312,
    height: 1855,
    copyright: "original",
    artist: "murpha",
  },
  {
    id: 12744186,
    imageUrl:
      "https://cdn.donmai.us/720x720/cc/16/cc164401c17fcfbe36ca94474bd1f44e.webp",
    width: 3277,
    height: 4096,
    copyright: "utau",
    artist: "myknock",
  },
  {
    id: 12742656,
    imageUrl:
      "https://cdn.donmai.us/720x720/72/28/72281d12edee7931254612490282303d.webp",
    width: 1792,
    height: 2048,
    copyright: "umamusume",
    artist: "johnholl0w",
  },
  {
    id: 12745265,
    imageUrl:
      "https://cdn.donmai.us/720x720/f5/18/f518e851a028619450e527e95701ea60.webp",
    width: 2201,
    height: 3131,
    copyright: "comiket 109",
    artist: "anno_masato",
  },
];
