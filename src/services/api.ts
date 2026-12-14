import "server-only";

import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";

// Node gives up on an address after 250 ms, too short for slow networks.
setDefaultAutoSelectFamilyAttemptTimeout(3000);

export class ApiError extends Error {
  constructor(
    readonly status: number,
    path: string,
  ) {
    super(`Danbooru answered ${status} for ${path}`);
  }
}

// "Sensitive" posts (rating:s) are only in All: too much for Safe, too little for NSFW.
export const ratingTags = { all: "", safe: "rating:g", nsfw: "rating:q,e" };

/** Calls the Danbooru API and throws an `ApiError` on an error status. */
export async function api<T>(
  path: string,
  params: URLSearchParams,
): Promise<T> {
  const response = await fetch(`https://danbooru.donmai.us${path}?${params}`, {
    // Cloudflare answers 403 to Node's default User-Agent.
    headers: { "User-Agent": "emaki/0.1" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new ApiError(response.status, path);
  return response.json();
}

/** Yesterday as YYYY-MM-DD. The current day starts out empty. */
export function lastFullDay(): string {
  // Danbooru's days follow New York time. en-CA formats dates as YYYY-MM-DD.
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "America/New_York",
  });
  // Not 24 hours ago: when the clock changes, a day there has 23 or 25 hours.
  const yesterday = new Date(today);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  return yesterday.toISOString().slice(0, 10);
}
