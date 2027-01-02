import { isCalm } from "./clock";

/** How many things beside each other come one after the other. */
const STEPS = 6;

/** What is still below the screen fades in once somebody scrolls to it. Without this script, or when
 * the visitor asked for less motion, everything simply stands there. */
export function startReveal() {
  if (isCalm()) return;

  const parts = [
    ...document.querySelectorAll<HTMLElement>(
      ".stream :is(h2, .lead, .entry, .outpost, .more), .post > :is(footer, .next), .prose img",
    ),
  ];

  const watcher = new IntersectionObserver((entries) => {
    const coming = entries.filter(({ isIntersecting }) => isIntersecting);

    coming.forEach(({ target }, index) => {
      const part = target as HTMLElement;

      part.style.setProperty("--step", String(Math.min(index, STEPS)));
      part.classList.add("coming");
      part.classList.remove("below");
      watcher.unobserve(part);
    });
  });

  // All are measured before one changes, so the browser lays the page out only once.
  const below = parts.filter((part) => part.getBoundingClientRect().top > innerHeight);

  for (const part of below) {
    part.classList.add("below");
    watcher.observe(part);
  }
}
