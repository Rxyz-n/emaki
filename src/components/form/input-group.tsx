"use client";

import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { Input } from "@/components/form/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const controlSelector = "[data-slot=input-group-control]";

/**
 * One field made of an input or textarea plus addons. In the DOM, put the addons
 * after the control (tab order) and place them with `align`.
 */
export function InputGroup({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      role="group"
      data-slot="input-group"
      className={cn(
        "group/input-group flex h-9 w-full min-w-0 items-center rounded-full border border-input bg-card transition-[border-color] duration-150 ease-[ease]",

        // Multi-line: a block radius instead of a pill.
        "has-[>textarea]:h-auto has-[>textarea]:rounded-[1.25rem]",
        "has-[>[data-align^=block]]:h-auto has-[>[data-align^=block]]:flex-col has-[>[data-align^=block]]:rounded-[1.25rem]",

        // Less space between the control and an addon beside it.
        "has-[>[data-align=inline-start]]:[&>input]:pl-2",
        "has-[>[data-align=inline-end]]:[&>input]:pr-2",

        // The control's states show on the whole group.
        "has-[[data-slot=input-group-control]:focus-visible]:outline-2 has-[[data-slot=input-group-control]:focus-visible]:outline-offset-2 has-[[data-slot=input-group-control]:focus-visible]:outline-ring",
        "has-[[data-slot=input-group-control][aria-invalid=true]]:border-destructive",
        "has-[[data-slot=input-group-control]:disabled]:opacity-50",

        className,
      )}
      {...props}
    />
  );
}

const inputGroupAddonVariants = cva(
  "flex shrink-0 cursor-text items-center gap-2 text-sm font-medium text-muted-foreground select-none [&>svg:not([class*='size-'])]:size-4",
  {
    variants: {
      align: {
        // Buttons sit 6px inside the pill on every side, so they are round too (concentric).
        "inline-start":
          "order-first pl-4 has-[>button]:ml-[-0.6875rem] [&>button]:rounded-full",
        "inline-end":
          "order-last pr-4 has-[>button]:mr-[-0.6875rem] [&>button]:rounded-full",
        "block-start": "order-first w-full px-4 pt-3",
        "block-end": "order-last w-full px-4 pb-3",
      },
    },
    defaultVariants: { align: "inline-start" },
  },
);

/** Pressing it anywhere except on a button focuses the control. */
export function InputGroupAddon({
  className,
  align = "inline-start",
  ...props
}: ComponentProps<"div"> & VariantProps<typeof inputGroupAddonVariants>) {
  return (
    <div
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      // On mousedown, not click: the control keeps focus, so the focus ring does not blink.
      onMouseDown={(event) => {
        if ((event.target as HTMLElement).closest("button")) return;
        event.preventDefault();
        event.currentTarget.parentElement
          ?.querySelector<HTMLElement>(controlSelector)
          ?.focus();
      }}
      {...props}
    />
  );
}

/** `sm` sizes are for `block-*` addons. Icon-only buttons need an `aria-label` and a tooltip. */
export function InputGroupButton({
  className,
  type = "button",
  variant = "ghost",
  tone = "secondary",
  size = "xs",
  ...props
}: Omit<ComponentProps<typeof Button>, "size" | "asChild"> & {
  size?: "xs" | "sm" | "icon-xs" | "icon-sm";
}) {
  return (
    <Button
      type={type}
      variant={variant}
      tone={tone}
      size={size}
      className={cn(
        // Solid `secondary` is the same color as the field.
        variant === "default" &&
          tone === "secondary" &&
          "bg-accent hover:bg-accent/70",
        className,
      )}
      {...props}
    />
  );
}

export function InputGroupText({
  className,
  ...props
}: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "flex items-center gap-2 font-normal [&>svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

export function InputGroupInput({
  className,
  ...props
}: ComponentProps<"input">) {
  return (
    <Input
      data-slot="input-group-control"
      className={cn(
        "flex-1 rounded-none border-0 bg-transparent outline-none group-has-[>[data-align^=block]]/input-group:flex-none disabled:opacity-100",
        className,
      )}
      {...props}
    />
  );
}

/** Grows with its content. */
export function InputGroupTextarea({
  className,
  ...props
}: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="input-group-control"
      className={cn(
        "field-sizing-content min-h-16 w-full min-w-0 flex-1 resize-none bg-transparent px-4 py-3 text-sm outline-none selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed pointer-coarse:text-base",
        className,
      )}
      {...props}
    />
  );
}
