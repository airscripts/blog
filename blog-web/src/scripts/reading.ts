import { drawRaptor } from "../world/raptor";
import { copyText, startCopying } from "./copy";
import { currentTheme, onThemeChange } from "./theme";

const SCALE = 0.24;

/** How many pixels of text Pyro passes with one turn of its legs. */
const STRIDE = 190;

/** The line under the bar, the button on code, the open part of the list, and sharing. */
export function startReading() {
  followReader();
  markParts();
  copyCode();
  startCopying();
}

function followReader() {
  const line = document.querySelector<HTMLElement>("#_read");
  const canvas = line?.querySelector("canvas");
  const context = canvas?.getContext("2d");
  const text = document.querySelector<HTMLElement>(".prose");

  if (!line || !canvas || !context || !text) return;

  let waits = false;

  const draw = () => {
    waits = false;

    const { top, height } = text.getBoundingClientRect();
    const part = Math.min(1, Math.max(0, (innerHeight * 0.4 - top) / height));

    line.style.setProperty("--part", String(part));
    context.clearRect(0, 0, canvas.width, canvas.height);

    drawRaptor(
      context,
      canvas.width / 2,
      canvas.height - 1,
      SCALE,
      { phase: (scrollY / STRIDE) * Math.PI * 2, stride: 1 },
      { night: currentTheme() === "night" ? 1 : 0 },
    );
  };

  const ask = () => {
    if (!waits) requestAnimationFrame(draw);
    waits = true;
  };

  line.hidden = false;
  draw();
  addEventListener("scroll", ask, { passive: true });
  onThemeChange(ask);
  addEventListener("resize", ask);
}

function markParts() {
  const links = new Map(
    [...document.querySelectorAll<HTMLAnchorElement>(".parts a")].map((link) => [
      decodeURIComponent(link.hash.slice(1)),
      link,
    ]),
  );

  const seen = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;

        for (const link of links.values()) link.removeAttribute("aria-current");
        links.get(target.id)?.setAttribute("aria-current", "true");
      }
    },
    { rootMargin: "-10% 0px -70%" },
  );

  for (const title of document.querySelectorAll(".prose h2")) seen.observe(title);

  // Folded from the start, because folding it later would move the text on a phone.
  if (innerWidth >= 1000) document.querySelector(".parts")?.setAttribute("open", "");
}

function copyCode() {
  for (const code of document.querySelectorAll<HTMLPreElement>(".prose pre")) {
    const box = document.createElement("div");
    const button = document.createElement("button");

    box.className = "code";
    button.type = "button";
    button.textContent = "Copy";

    button.addEventListener("click", async () => {
      button.textContent = (await copyText(code.textContent ?? "")) ? "Copied" : "Failed";
      setTimeout(() => (button.textContent = "Copy"), 2000);
    });

    code.replaceWith(box);
    box.append(code, button);
  }
}
