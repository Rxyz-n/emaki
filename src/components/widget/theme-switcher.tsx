"use client";

import { Moon, Sun } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { flipTheme } from "@/lib/theme";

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
  // On phones the circle is drawn in a box that also covers the address bar, so its center can be higher than the button.
  const { height } = getComputedStyle(
    document.documentElement,
    "::view-transition-group(root)",
  );
  const addressBar = parseFloat(height) - innerHeight || 0;
  // Reaches the farthest corner. If it stopped short, the rest would change all at once at the end.
  const radius = Math.hypot(
    Math.max(x, innerWidth - x),
    Math.max(y, innerHeight - y + addressBar),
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
      clientX >= box.left &&
      clientX <= box.right &&
      clientY >= box.top &&
      clientY <= box.bottom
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

/** Changes between dark, the default, and light. The icon and the text show the current theme. */
export function ThemeSwitcher() {
  return (
    <Button
      type="button"
      variant="outline"
      tone="secondary"
      title="Switch theme"
      onClick={(event) => switchTheme(event.currentTarget)}
      // Same width for both texts.
      className="min-w-24"
    >
      <Sun className="dark:hidden" />
      <Moon className="hidden dark:block" />
      {/* In CSS, because the server does not know the theme. */}
      <span className="dark:hidden">Light</span>
      <span className="hidden dark:block">Dark</span>
    </Button>
  );
}
