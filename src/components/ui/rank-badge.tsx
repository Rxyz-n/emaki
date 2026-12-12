export function RankBadge({ rank }: { rank: number }) {
  const color =
    rank === 1
      ? "bg-primary text-primary-foreground"
      : "bg-muted text-foreground";
  return (
    <span
      className={`flex h-8 min-w-8 items-center justify-center rounded-full px-2 font-bold ${color}`}
    >
      #{rank}
    </span>
  );
}
