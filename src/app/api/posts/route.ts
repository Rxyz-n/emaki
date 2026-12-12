import { parsePostType, parseRating } from "@/lib/advanced-config";
import { feedTabs, getFeedPage, isFeedPageParam } from "@/services/posts";

/** Feed pages for infinite scroll: `?tab=<FeedTab>&page=<nextPage>&rating=safe&type=all`. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const tab = feedTabs.find((tab) => tab === params.get("tab"));
  const page = params.get("page");
  if (!tab || (page !== null && !isFeedPageParam(tab, page))) {
    return Response.json({ error: "Invalid tab or page" }, { status: 400 });
  }

  try {
    const filter = {
      rating: parseRating(params.get("rating")),
      type: parsePostType(params.get("type")),
    };
    return Response.json(await getFeedPage(tab, page, filter));
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Danbooru is unavailable" }, { status: 502 });
  }
}
