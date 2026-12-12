// Runs as an inline script too, so it cannot use anything from outside itself.
export function applySavedTheme() {
  try {
    const isLight = localStorage.getItem("theme") === "light";
    document.documentElement.classList.toggle("dark", !isLight);
  } catch {
    // Storage can be blocked. The page then stays dark, the default.
  }
}

/** For a `<script>` in `<head>`: it runs before the first paint, so a saved light theme does not flash dark. */
export const themeScript = `(${applySavedTheme})()`;

/** Changes and saves the theme, without any transition. */
export function flipTheme() {
  const isDark = document.documentElement.classList.toggle("dark");
  // Otherwise each control fades to its new colors at its own speed.
  for (const animation of document.getAnimations()) {
    if (animation instanceof CSSTransition) animation.finish();
  }
  try {
    localStorage.setItem("theme", isDark ? "dark" : "light");
  } catch {
    // Storage can be blocked. The choice then lasts until the page reloads.
  }
}
