"use server";

import { cookies } from "next/headers";

import {
  parseFeedLayout,
  parsePostType,
  parseRating,
  type FeedLayout,
  type PostType,
  type Rating,
} from "@/lib/advanced-config";

// Each choice has its own cookie, so two quick changes cannot overwrite each other.
async function saveCookie(name: string, value: string) {
  const cookieStore = await cookies();
  cookieStore.set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function saveRating(rating: Rating) {
  await saveCookie("rating", parseRating(rating));
}

export async function savePostType(type: PostType) {
  await saveCookie("type", parsePostType(type));
}

export async function saveFeedLayout(layout: FeedLayout) {
  await saveCookie("layout", parseFeedLayout(layout));
}

/** Without their cookies, rating and type fall back to Safe and All. */
export async function resetFilters() {
  const cookieStore = await cookies();
  cookieStore.delete("rating");
  cookieStore.delete("type");
}
