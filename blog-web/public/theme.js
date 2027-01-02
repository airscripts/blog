// Runs before the first paint: the saved choice wins, and the system decides without one.
(() => {
  let saved = null;

  try {
    saved = localStorage.getItem("theme");
  } catch {
    // A browser that blocks storage follows the system.
  }

  const dark = matchMedia("(prefers-color-scheme: dark)").matches;

  document.documentElement.dataset.theme =
    saved === "day" || saved === "night" ? saved : dark ? "night" : "day";

  // Safari shows that something is pressed only on a page that listens for touches.
  document.addEventListener("touchstart", () => {}, { passive: true });
})();
