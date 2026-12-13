import { maxTagLength } from "@/lib/utils";
import { getTagSuggestions } from "@/services/tags";

/** Suggestions while typing in the search box: `?q=<text>`. */
export async function GET(request: Request) {
  // Danbooru ignores case. Lower case gives one cache entry for "Miku" and "miku".
  const text = new URL(request.url).searchParams.get("q")?.trim().toLowerCase();
  if (!text || text.length > maxTagLength)
    return Response.json({ error: "Invalid text" }, { status: 400 });

  try {
    return Response.json(await getTagSuggestions(text));
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Danbooru is unavailable" }, { status: 502 });
  }
}
