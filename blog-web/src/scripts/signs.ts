import { paintSign, type Sign } from "../world/signs";
import { currentTheme, onThemeChange } from "./theme";

/** Draws the signs of the page, and again in the other light after a change. */
export function startSigns() {
  const signs = [...document.querySelectorAll<HTMLCanvasElement>("canvas[data-sign]")];

  const paint = () => {
    const night = currentTheme() === "night" ? 1 : 0;

    for (const canvas of signs) paintSign(canvas, canvas.dataset.sign as Sign, night);
  };

  paint();
  onThemeChange(paint);
}
