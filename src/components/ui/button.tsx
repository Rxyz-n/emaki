import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center text-sm font-medium whitespace-nowrap transition-[opacity,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:opacity-70 disabled:pointer-events-none disabled:opacity-50 [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "",
        outline: "border",
        ghost: "",
        link: "underline-offset-4 hover:underline",
      },
      tone: { default: "", secondary: "", destructive: "" },
      size: {
        default:
          "h-9 gap-2 rounded-full px-4 [&>svg:not([class*='size-'])]:size-4",
        xs: "h-6 gap-1 rounded-md px-2 [&>svg:not([class*='size-'])]:size-3.5",
        sm: "h-8 gap-1.5 rounded-full px-3 [&>svg:not([class*='size-'])]:size-4",
        lg: "h-11 gap-2 rounded-full px-4.5 [&>svg:not([class*='size-'])]:size-4.5",
        icon: "size-9 rounded-full [&>svg:not([class*='size-'])]:size-4",
        "icon-xs": "size-6 rounded-md [&>svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8 rounded-full [&>svg:not([class*='size-'])]:size-4",
        "icon-lg":
          "size-11 rounded-full [&>svg:not([class*='size-'])]:size-4.5",
      },
    },
    // Colors depend on both `variant` and `tone`.
    compoundVariants: [
      {
        variant: "default",
        tone: "default",
        class: "bg-primary text-primary-foreground hover:bg-primary/90",
      },
      {
        variant: "default",
        tone: "secondary",
        class: "bg-secondary text-secondary-foreground hover:bg-accent",
      },
      {
        variant: "default",
        tone: "destructive",
        class: "bg-destructive text-background hover:bg-destructive/90",
      },
      {
        variant: "outline",
        tone: "default",
        class: "border-primary-text/40 text-primary-text hover:bg-primary/10",
      },
      {
        variant: "outline",
        tone: "secondary",
        class:
          "bg-background text-foreground hover:bg-accent hover:text-accent-foreground",
      },
      {
        variant: "outline",
        tone: "destructive",
        class: "border-destructive/40 text-destructive hover:bg-destructive/10",
      },
      {
        variant: "ghost",
        tone: "default",
        class: "text-primary-text hover:bg-primary/10",
      },
      {
        variant: "ghost",
        tone: "secondary",
        class: "hover:bg-accent hover:text-accent-foreground",
      },
      {
        variant: "ghost",
        tone: "destructive",
        class: "text-destructive hover:bg-destructive/10",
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
    defaultVariants: { variant: "default", tone: "default", size: "default" },
  },
);

/**
 * Submits its form unless `type="button"`. Icon-only buttons need an `aria-label` and a tooltip.
 * `asChild` styles the child instead: `<Button asChild><Link href="/">Home</Link></Button>`.
 */
export function Button({
  className,
  variant,
  tone,
  size,
  asChild = false,
  ...props
}: ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, tone, size }), className)}
      {...props}
    />
  );
}
