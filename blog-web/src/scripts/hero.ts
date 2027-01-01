import { Pyro } from "../hero/pyro";
import { Speech } from "../hero/speech";
import { clamp } from "../world/math";
import { Landscape } from "../world/landscape";
import { type Area, isIn } from "../world/view";
import { breathe, type Frame, isCalm, startClock } from "./clock";
import { currentTheme, onThemeChange, setSunset, type Theme, toggleTheme } from "./theme";

const HELLOS = [
  "Dear diary.",
  "Day 24,000,000,000.",
  "I leave tracks, not cookies.",
  "Chapter one: I was hungry.",
  "Shh. They are drinking.",
  "One step at a time. Meep.",
];

/** How long the sky takes from day to night, in seconds. */
const SUNSET = 3.2;

/** How long Pyro keeps looking at a pointer that rests, in seconds. */
const ATTENTION = 4;

/** How far a star shines to each side, in pixels of the picture. */
const STAR = 3;

/** Screen pixels for each pixel of the picture. */
const cellSize = () => (innerWidth < 700 ? 2 : innerWidth < 1900 ? 3 : 4);

const nightOf = (theme: Theme) => (theme === "night" ? 1 : 0);

export function startHero() {
  const hero = document.querySelector<HTMLElement>(".hero");
  const find = <T extends HTMLElement>(name: string) => hero?.querySelector<T>(`.${name}`);

  const canvas = find<HTMLCanvasElement>("landscape");
  const bubble = find("bubble");
  const status = find("status");
  const title = hero?.querySelector("header");
  const link = hero?.querySelector(".actions");
  const lightButton = find<HTMLButtonElement>("light");
  const longneckButton = find<HTMLButtonElement>("longneck");
  const pyroButton = find<HTMLButtonElement>("pyro");

  if (!hero || !canvas || !bubble || !status || !title) return;
  if (!lightButton || !longneckButton || !pyroButton) return;

  const landscape = new Landscape(canvas, {
    lights: { wide: 0.27, narrow: 0.43 },
  });

  const { view, particles } = landscape;
  const speech = new Speech(bubble, status);
  const pyro = new Pyro(landscape);
  const pointer = { x: 0, at: -Infinity };

  let titleArea: Area | undefined;
  let linkArea: Area | undefined;
  let now = 0;
  let hellos = 0;
  let isSeen = true;

  /** The page changes its colors when the sun touches the hills. */
  let halfway: (() => void) | undefined;
  let goal = nightOf(currentTheme());

  view.night = goal;

  const turnSky = (step: number) => {
    if (view.night === goal) return;

    view.night = clamp(view.night + (Math.sign(goal - view.night) * step) / SUNSET);

    if (Math.abs(goal - view.night) < 0.5) {
      halfway?.();
      halfway = undefined;
    }
  };

  const shootStar = (step: number) => {
    const isQuiet = view.night === 1 && !particles.hasStar;

    if (!isQuiet || Math.random() >= step / 10) return;

    particles.shootStar(view);
    pyro.duck();
    speech.say("Not again.", 2.2);
  };

  const place = (button: HTMLElement, x: number, y: number, width: number, height: number) => {
    const { cell } = view;
    const isBehindLink = isIn(linkArea, x + width / 2, y + height / 2);

    // Whoever stands on it with the keyboard keeps their place while the light changes.
    button.hidden = isBehindLink && button !== document.activeElement;
    button.style.left = `${x * cell}px`;
    button.style.top = `${y * cell}px`;
    button.style.width = `${width * cell}px`;
    button.style.height = `${height * cell}px`;
  };

  /** The things to click are drawn, so invisible buttons follow them, and go while a link covers them. */
  const placeButtons = () => {
    const { cell, ground } = view;
    const { leader, lights } = landscape;
    const { x, scale } = pyro;
    const light = goal === 1 ? lights.moon : lights.sun;
    const size = Math.max(60 / cell, lights.radius * 2.4);

    place(lightButton, light.x - size / 2, light.y - size / 2, size, size);
    const wide = Math.max(44 / cell, 90 * leader.scale);
    const high = Math.max(44 / cell, 104 * leader.scale);

    place(longneckButton, leader.x - wide / 2, leader.y - high, wide, high);
    // The tail is left out, and lies on the other side when Pyro turns.
    place(
      pyroButton,
      x - (pyro.heading > 0 ? 26 : 52) * scale,
      ground - 66 * scale,
      78 * scale,
      66 * scale,
    );

    speech.moveTo(
      (x + pyro.heading * 30 * scale) * cell,
      (ground - 73 * scale - pyro.lift) * cell,
      titleArea && { right: titleArea.right * cell, bottom: titleArea.bottom * cell },
    );
  };

  /** Where ELEMENT stands in the picture, with ROOM around it. */
  const areaOf = (element: Element, room = 0): Area => {
    const { cell } = view;
    const { left, top, right, bottom } = element.getBoundingClientRect();
    const above = hero.getBoundingClientRect().top;

    return {
      left: left / cell - room,
      top: (top - above) / cell - room,
      right: right / cell + room,
      bottom: (bottom - above) / cell + room,
    };
  };

  let drawStill = () => {};

  const measure = () => {
    view.title = areaOf(title, STAR);
    titleArea = areaOf(title);

    if (link) linkArea = areaOf(link);

    // A font that comes late changes the height of the page, and a still picture has to follow.
    if (isCalm()) drawStill();
  };

  const draw = ({ time, step, still }: Frame) => {
    now = time;
    turnSky(step);

    // Who asks for less motion during a sunset gets its end at once.
    if (still && isCalm() && view.night !== goal) {
      const change = halfway;

      view.night = goal;
      halfway = undefined;
      change?.();
    }

    if (landscape.fit(cellSize())) pyro.settle();

    // Nobody sees it, so only the light goes on, which the whole page follows.
    if (!isSeen && !still) return;

    view.follow(step);

    if (!still) {
      shootStar(step);
      pyro.update(step);
    }

    const watched = time - pointer.at < ATTENTION ? pointer.x : undefined;

    landscape.drawBehind(time, !still);
    pyro.draw(time, still, watched);
    landscape.drawInFront(time);
    placeButtons();
  };

  // Each picture is a task of its own, or a slow phone would stand still while the page opens.
  const open = async () => {
    landscape.fit(cellSize());
    pyro.settle();

    const sizes = new ResizeObserver(measure);

    for (const element of [hero, title, link]) if (element) sizes.observe(element);

    while (landscape.warm()) await breathe();

    drawStill = startClock(draw);

    new IntersectionObserver(([entry]) => {
      isSeen = entry!.isIntersecting;
    }).observe(hero);
  };

  void open();

  // The slow sunset is for whoever likes motion. For anybody else a switch has to be a switch.
  setSunset((theme, change) => {
    if (isCalm()) return false;

    if (view.night === 0 || view.night === 1) landscape.toNight = theme === "night";

    goal = nightOf(theme);
    halfway = change;

    return true;
  });

  onThemeChange((theme) => {
    if (goal === nightOf(theme) && view.night !== goal && !isCalm()) return;

    goal = nightOf(theme);
    view.night = goal;
    landscape.toNight = theme === "night";
    halfway = undefined;
    drawStill();
  });

  hero.addEventListener("pointermove", ({ clientX }) => {
    pointer.x = clientX / innerWidth;
    pointer.at = now;
  });

  lightButton.addEventListener("click", toggleTheme);

  pyroButton.addEventListener("click", () => {
    speech.answer(HELLOS[hellos % HELLOS.length]!);
    hellos += 1;

    if (isCalm()) return;

    pyro.jump();
    particles.burst(pyro.x, view.ground - 20 * view.unit);
  });

  longneckButton.addEventListener("click", () => {
    speech.answer("It looked up. It knows me.");

    if (isCalm()) return;

    landscape.call(now);
    pyro.pause(3);
  });
}
