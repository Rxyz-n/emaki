import { parsePostType, parseRating } from "@/lib/advanced-config";
import {
  feedTabs,
  getFeedPage,
  isFeedPageParam,
  isTag,
} from "@/services/posts";

/** Feed pages for infinite scroll, and for Pages when the server could not load one: `?tab=<FeedTab>&page=<nextPage>&rating=safe&type=all&tag=<tag>`. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const tab = feedTabs.find((tab) => tab === params.get("tab"));
  const page = params.get("page");
  const tag = params.get("tag") ?? undefined;
  if (
    !tab ||
    (page !== null && !isFeedPageParam(tab, page)) ||
    (tag !== undefined && !isTag(tag))
  ) {
    return Response.json(
      { error: "Invalid tab, page or tag" },
      { status: 400 },
    );
  }

  try {
    const query = {
      rating: parseRating(params.get("rating")),
      type: parsePostType(params.get("type")),
      tag,
    };
    return Response.json(await getFeedPage(tab, page, query));
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Danbooru is unavailable" }, { status: 502 });
  }
}
