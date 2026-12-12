import { getFeedPage, isFeedPageParam } from "@/services/posts";

/** Feed pages for infinite scroll: `?tab=hot|new&page=<nextPage>`. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const tab = params.get("tab");
  const page = params.get("page");
  if (
    (tab !== "hot" && tab !== "new") ||
    (page !== null && !isFeedPageParam(tab, page))
  ) {
    return Response.json({ error: "Invalid tab or page" }, { status: 400 });
  }

  try {
    return Response.json(await getFeedPage(tab, page));
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Danbooru is unavailable" }, { status: 502 });
  }
}
