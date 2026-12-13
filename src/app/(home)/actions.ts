"use server";

import { cookies } from "next/headers";
import { redirect, RedirectType } from "next/navigation";

import {
  parseFeedLayout,
  parseFeedPaging,
  parsePostType,
  parseRating,
  type FeedLayout,
  type FeedPaging,
  type PostFilter,
} from "@/lib/advanced-config";

async function saveCookie(name: string, value: string) {
  const cookieStore = await cookies();
  cookieStore.set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
}

/** Any address works as the base: only a link to another site replaces it. */
function isLocal(href: string) {
  const base = "http://localhost";
  return new URL(href, base).origin === base;
}

/** `href`: the page to open after saving. Without it, the current page reloads its data. */
export async function saveOptions(
  {
    rating,
    type,
    layout,
    paging,
  }: PostFilter & { layout: FeedLayout; paging: FeedPaging },
  href?: string,
) {
  await saveCookie("rating", parseRating(rating));
  await saveCookie("type", parsePostType(type));
  await saveCookie("layout", parseFeedLayout(layout));
  await saveCookie("paging", parseFeedPaging(paging));
  if (href && isLocal(href)) redirect(href, RedirectType.replace);
}

/** Without their cookies, rating and type fall back to Safe and All. */
export async function resetFilters() {
  const cookieStore = await cookies();
  cookieStore.delete("rating");
  cookieStore.delete("type");
}
