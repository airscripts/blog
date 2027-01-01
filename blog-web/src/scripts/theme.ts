export type Theme = "day" | "night";

/** Shows the way to THEME and calls CHANGE when the page should follow, or refuses. */
type Sunset = (theme: Theme, change: () => void) => boolean;

const KEY = "theme";
const root = document.documentElement;
const changes = new EventTarget();

let sunset: Sunset | undefined;

/** What the visitor chose, which the page may still be on its way to. */
let wanted: Theme = currentTheme();

export function currentTheme(): Theme {
  return root.dataset.theme === "night" ? "night" : "day";
}

function remember(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Without storage the choice lasts until the next page.
  }
}

function remembered(): Theme | undefined {
  try {
    const saved = localStorage.getItem(KEY);

    return saved === "day" || saved === "night" ? saved : undefined;
  } catch {
    return undefined;
  }
}

function setTheme(theme: Theme) {
  wanted = theme;
  root.dataset.theme = theme;
  changes.dispatchEvent(new Event("change"));
}

export function onThemeChange(listener: (theme: Theme) => void) {
  changes.addEventListener("change", () => listener(currentTheme()));
}

/** Lets a landscape turn day into night before the page changes its colors. */
export function setSunset(turn: Sunset) {
  sunset = turn;
}

/** Changes to the other light and keeps it as the visitor's choice. */
export function toggleTheme() {
  const theme = wanted === "night" ? "day" : "night";

  wanted = theme;
  remember(theme);

  if (!sunset?.(theme, () => setTheme(theme))) setTheme(theme);
}

export function startTheme() {
  const button = document.querySelector<HTMLButtonElement>("#_theme");
  const system = matchMedia("(prefers-color-scheme: dark)");

  if (!button) return;

  const label = () => {
    const other = currentTheme() === "night" ? "Day" : "Night";

    button.setAttribute("aria-label", `Switch To ${other}`);
  };

  label();
  button.hidden = false;

  button.addEventListener("click", toggleTheme);
  onThemeChange(label);

  // The choice of the visitor counts, and the system decides until there is one.
  const follow = () => {
    const theme = remembered() ?? (system.matches ? "night" : "day");

    if (theme !== wanted) setTheme(theme);
  };

  system.addEventListener("change", follow);
  // Another tab may have changed it, also while this page waited for the Back button.
  addEventListener("storage", follow);
  addEventListener("pageshow", ({ persisted }) => {
    if (persisted) follow();
  });
}
