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
    const media = (await getPost(Number(id)))?.media;
    if (!media) return Response.json({ error: "No image" }, { status: 404 });
    const preview = await fetch(media.previewUrl, {
      // Cloudflare answers 403 to Node's default User-Agent.
      headers: { "User-Agent": "emaki/0.1" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!preview.ok) throw new Error(`Danbooru's CDN: ${preview.status}`);

    // Made tiny first, so that no detail is left to bring back.
    const tiny = await sharp(await preview.arrayBuffer())
      .resize(8, 8, { fit: "inside" })
      .toBuffer();
    const blurred = await sharp(tiny)
      .resize(1200, 630)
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
