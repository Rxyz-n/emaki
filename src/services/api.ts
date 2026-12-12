import "server-only";

/** Calls the Danbooru API and throws on an error status. */
export async function api<T>(
  path: string,
  params: URLSearchParams,
): Promise<T> {
  const response = await fetch(`https://danbooru.donmai.us${path}?${params}`, {
    // Cloudflare answers 403 to Node's default User-Agent.
    headers: { "User-Agent": "emaki/0.1" },
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Danbooru answered ${response.status} for ${path}`);
  }
  return response.json();
}

/** Yesterday as YYYY-MM-DD. The current day starts out empty. */
export function lastFullDay(): string {
  // Danbooru's days follow New York time. en-CA formats dates as YYYY-MM-DD.
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  return yesterday.toLocaleDateString("en-CA", {
    timeZone: "America/New_York",
  });
}
