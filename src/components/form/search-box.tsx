import type { ComponentProps } from "react";
import { Search } from "@/components/icons";

export function SearchBox({
  label,
  placeholder,
  name,
  className = "",
  ...formProps
}: ComponentProps<"form"> & {
  label: string;
  placeholder: string;
  name: string;
}) {
  return (
    <form
      role="search"
      className={`flex h-11 items-center gap-2.5 rounded-full border border-input bg-card px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring ${className}`}
      {...formProps}
    >
      <Search
        animated={false}
        className="size-[1.125rem] shrink-0 text-muted-foreground"
      />
      <input
        type="search"
        name={name}
        aria-label={label}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground pointer-coarse:text-base"
      />
    </form>
  );
}
