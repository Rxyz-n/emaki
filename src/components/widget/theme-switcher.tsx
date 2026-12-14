"use client";

import { useLayoutEffect } from "react";

import { Moon, Sun } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { applySavedTheme, flipTheme } from "@/lib/theme";

/** The circle, while it runs. */
let reveal: Animation | null = null;

/** The new theme grows out of the button as a circle. Another click sends the circle back from where it is. */
async function switchTheme(button: HTMLElement) {
  if (reveal) return reveal.reverse();
  if (!document.startViewTransition) return flipTheme();

  const transition = document.startViewTransition(flipTheme);
  try {
    await transition.ready;
  } catch {
    // The browser skipped the animation, for example in a hidden tab. The theme still changes.
    return;
  }
  // The browser's own cross-fade runs instead: see globals.css.
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const box = button.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  // Reaches the farthest corner.
  const radius = Math.hypot(
    Math.max(x, innerWidth - x),
    Math.max(y, innerHeight - y),
  );
  const easing = "cubic-bezier(0.32, 0.72, 0, 1)";

  const circle = document.documentElement.animate(
    {
      clipPath: [
        `circle(0 at ${x}px ${y}px)`,
        `circle(${radius}px at ${x}px ${y}px)`,
      ],
    },
    {
      duration: 500,
      easing,
      fill: "both",
      pseudoElement: "::view-transition-new(root)",
    },
  );
  circle.onfinish = () => {
    // Sent back: the old theme covers the page again, so make it the real one.
    if (circle.playbackRate < 0) flipTheme();
  };
  reveal = circle;

  // Until the circle is done, the browser sends every click to <html> and none to the button.
  const root = document.documentElement;
  const onRootClick = ({ target, clientX, clientY }: MouseEvent) => {
    if (
      target === root &&
      Math.hypot(clientX - x, clientY - y) <= box.width / 2
    ) {
      circle.reverse();
    }
  };
  root.addEventListener("click", onRootClick);
  transition.finished.then(() => {
    root.removeEventListener("click", onRootClick);
    circle.cancel();
    reveal = null;
  });

  for (const icon of button.querySelectorAll("svg")) {
    icon.animate(
      { rotate: ["-90deg", "0deg"], scale: [0.5, 1] },
      { duration: 500, easing },
    );
  }
}

/** Changes between dark, the default, and light. The icon shows the current theme. */
export function ThemeSwitcher() {
  // In development, Strict Mode puts back the class that `themeScript` removed.
  useLayoutEffect(applySavedTheme, []);

  return (
    <Button
      type="button"
      variant="outline"
      tone="secondary"
      size="icon-sm"
      title="Switch theme"
      onClick={(event) => switchTheme(event.currentTarget)}
      className="bg-card max-sm:size-11"
    >
      <Sun className="dark:hidden" />
      <Moon className="hidden dark:block" />
      {/* In CSS, because the server does not know the theme. */}
      <span className="sr-only dark:hidden">Switch to dark theme</span>
      <span className="sr-only hidden dark:block">Switch to light theme</span>
    </Button>
  );
}
