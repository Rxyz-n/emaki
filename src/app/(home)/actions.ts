"use server";

import { cookies } from "next/headers";
import { redirect, RedirectType } from "next/navigation";

import {
  parseFeedLayout,
  parsePostType,
  parseRating,
  type FeedLayout,
  type PostFilter,
} from "@/lib/advanced-config";

import { homeHref, parseHomeView, type HomeView } from "./view";

async function saveCookie(name: string, value: string) {
  const cookieStore = await cookies();
  cookieStore.set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
}

/** `view`: only when the period changed. It is in the URL, so saving it opens that URL. */
export async function saveOptions(
  { rating, type, layout }: PostFilter & { layout: FeedLayout },
  view?: HomeView,
) {
  await saveCookie("rating", parseRating(rating));
  await saveCookie("type", parsePostType(type));
  await saveCookie("layout", parseFeedLayout(layout));
  if (view) redirect(homeHref(parseHomeView(view)), RedirectType.replace);
}

/** Without their cookies, rating and type fall back to Safe and All. */
export async function resetFilters() {
  const cookieStore = await cookies();
  cookieStore.delete("rating");
  cookieStore.delete("type");
}
