import Link from "next/link";

const categoryColors = {
  general: "text-tag-general",
  copyright: "text-tag-copyright",
};

export function TagChip({
  name,
  category,
}: {
  name: string;
  category: keyof typeof categoryColors;
}) {
  return (
    <Link
      href={`/t/${encodeURIComponent(name)}`}
      className={`flex h-8 items-center rounded-full bg-secondary px-3 font-medium hover:bg-accent active:opacity-70 ${categoryColors[category]}`}
    >
      #{name}
    </Link>
  );
}
