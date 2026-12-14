import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-md border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-[color,background-color,opacity] [a&]:active:opacity-70 [&>svg]:pointer-events-none [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "",
        outline: "border-border",
        ghost: "",
        link: "underline-offset-4 [a&]:hover:underline",
      },
      tone: { default: "", secondary: "", destructive: "" },
    },
    // Colors depend on both `variant` and `tone`.
    compoundVariants: [
      {
        variant: "default",
        tone: "default",
        class: "bg-primary text-primary-foreground [a&]:hover:bg-primary/90",
      },
      {
        variant: "default",
        tone: "secondary",
        class: "bg-secondary text-secondary-foreground [a&]:hover:bg-accent",
      },
      {
        variant: "default",
        tone: "destructive",
        class: "bg-destructive text-background [a&]:hover:bg-destructive/90",
      },
      {
        variant: "outline",
        tone: "default",
        class:
          "border-primary-text/40 text-primary-text [a&]:hover:bg-primary/10",
      },
      {
        variant: "outline",
        tone: "secondary",
        class:
          "bg-background text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
      },
      {
        variant: "outline",
        tone: "destructive",
        class:
          "border-destructive/40 text-destructive [a&]:hover:bg-destructive/10",
      },
      {
        variant: "ghost",
        tone: "default",
        class: "text-primary-text [a&]:hover:bg-primary/10",
      },
      {
        variant: "ghost",
        tone: "secondary",
        class: "[a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
      },
      {
        variant: "ghost",
        tone: "destructive",
        class: "text-destructive [a&]:hover:bg-destructive/10",
      },
      {
        variant: "link",
        tone: "default",
        class: "text-primary-text",
      },
      {
        variant: "link",
        tone: "secondary",
        class: "text-foreground",
      },
      {
        variant: "link",
        tone: "destructive",
        class: "text-destructive",
      },
    ],
    defaultVariants: { variant: "default", tone: "default" },
  },
);

/**
 * Short status or label. Not clickable by itself; for a link use `asChild`:
 * `<Badge asChild><Link href="/">Home</Link></Badge>`.
 */
export function Badge({
  className,
  variant,
  tone,
  asChild = false,
  ...props
}: ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";
  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant, tone }), className)}
      {...props}
    />
  );
}
