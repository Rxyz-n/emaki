import sharp from "sharp";

import { getPost, isPostId } from "@/services/posts";

/** The post's image as only a few patches of color, for link previews of NSFW posts. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/posts/[id]/blur">,
) {
  const { id } = await params;
  if (!isPostId(id))
    return Response.json({ error: "Invalid id" }, { status: 400 });

  try {
    const post = await getPost(Number(id));
    if (!post?.media)
      return Response.json({ error: "No image" }, { status: 404 });
    const preview = await fetch(post.media.previewUrl, {
      // Cloudflare answers 403 to Node's default User-Agent.
      headers: { "User-Agent": "emaki/0.1" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!preview.ok) throw new Error(`Danbooru's CDN: ${preview.status}`);

    // Made tiny first, so that no detail is left to bring back.
    const tiny = await sharp(await preview.arrayBuffer())
      .resize(8, 8, { fit: "inside" })
      .toBuffer();
    // The tiny image is too small to have the exact shape of the post.
    const scale = 1200 / Math.max(post.width, post.height);
    const sideOf = (side: number) => Math.max(Math.round(side * scale), 1);
    const blurred = await sharp(tiny)
      .resize(sideOf(post.width), sideOf(post.height), { fit: "fill" })
      .blur(20)
      .jpeg({ quality: 70 })
      .toBuffer();
    return new Response(new Uint8Array(blurred), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "public, max-age=86400, s-maxage=31536000",
      },
    });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Danbooru is unavailable" }, { status: 502 });
  }
}
