/** The first one is the default. Their colors are in globals.css. */
export const accents = ["neutral", "sakura", "yamabuki", "asagi"] as const;
export type Accent = (typeof accents)[number];

// Runs as an inline script too, so it cannot use anything from outside itself.
export function applySavedTheme() {
  try {
    const isLight = localStorage.getItem("theme") === "light";
    document.documentElement.classList.toggle("dark", !isLight);
    const accent = localStorage.getItem("accent");
    if (accent) document.documentElement.dataset.accent = accent;
  } catch {
    // Storage can be blocked. The page then stays dark, the default.
  }
}

/** For a `<script>` in `<head>`: it runs before the first paint, so a saved theme or accent does not flash the default. */
export const themeScript = `(${applySavedTheme})()`;

/** Otherwise each control fades to its new colors at its own speed. */
function finishTransitions() {
  for (const animation of document.getAnimations()) {
    if (animation instanceof CSSTransition) animation.finish();
  }
}

/** Changes and saves the theme, without any transition. */
export function flipTheme() {
  const isDark = document.documentElement.classList.toggle("dark");
  finishTransitions();
  try {
    localStorage.setItem("theme", isDark ? "dark" : "light");
  } catch {
    // Storage can be blocked. The choice then lasts until the page reloads.
  }
}

/** Only in the browser: the server does not know the accent. */
export function getAccent() {
  return (document.documentElement.dataset.accent ?? accents[0]) as Accent;
}

/** Changes and saves the accent, without any transition. */
export function setAccent(accent: Accent) {
  const { dataset } = document.documentElement;
  const isDefault = accent === accents[0];
  if (isDefault) delete dataset.accent;
  else dataset.accent = accent;
  finishTransitions();
  try {
    if (isDefault) localStorage.removeItem("accent");
    else localStorage.setItem("accent", accent);
  } catch {
    // Storage can be blocked. The choice then lasts until the page reloads.
  }
}
