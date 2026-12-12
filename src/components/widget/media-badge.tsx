import { Play } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { formatDuration } from "@/lib/format-duration";
import type { Post } from "@/services/posts";

/** Marks posts that move, because their cards show a still image. Needs a `relative` parent. */
export function MediaBadge({
  isVideo,
  duration,
}: Pick<Post, "isVideo" | "duration">) {
  // Still images and GIFs with one frame have no duration.
  if (duration === null) return null;
  return (
    <Badge
      tone="secondary"
      className="absolute bottom-2.5 left-2.5 font-mono tabular-nums"
    >
      {isVideo ? (
        <>
          <Play animated={false} />
          <span className="sr-only">Video, </span>
          {formatDuration(duration)}
        </>
      ) : (
        "GIF"
      )}
    </Badge>
  );
}
