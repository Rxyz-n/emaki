import { parseRating } from "@/lib/advanced-config";
import { getPost, getSimilarPosts, isPostId } from "@/services/posts";

/** Every post that "More like this" can show, closest first: `?rating=safe`. The browser skips those it has shown before. */
export async function GET(
  request: Request,
  { params }: RouteContext<"/api/posts/[id]/similar">,
) {
  const { id } = await params;
  if (!isPostId(id))
    return Response.json({ error: "Invalid id" }, { status: 400 });

  try {
    const post = await getPost(Number(id));
    if (!post) return Response.json({ error: "No such post" }, { status: 404 });
    const rating = parseRating(new URL(request.url).searchParams.get("rating"));
    return Response.json(await getSimilarPosts(post, rating));
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Danbooru is unavailable" }, { status: 502 });
  }
}
