/** Where the words of the page end, to the right and below. */
interface Edges {
  right: number;
  bottom: number;
}

/** The room between the bubble and the edge of the screen, and between it and the words. */
const MARGIN = 8;
const GAP = 4;

/** The bubble above Pyro, and the same words for people who listen to the page. */
export class Speech {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private place: { x: number; y: number; words?: Edges | undefined } = { x: 0, y: 0 };

  constructor(
    private readonly bubble: HTMLElement,
    private readonly status: HTMLElement,
  ) {}

  /** Says TEXT for so many SECONDS. */
  say(text: string, seconds = 1.8) {
    this.bubble.textContent = text;
    this.bubble.classList.add("on");
    // A longer text needs more room from the edge of the screen.
    this.moveTo(this.place.x, this.place.y, this.place.words);

    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.bubble.classList.remove("on"), seconds * 1000);
  }

  /** Answers something the visitor did, which a screen reader announces too. */
  answer(text: string, seconds?: number) {
    this.status.textContent = text;
    this.say(text, seconds);
  }

  /** Puts the end of the bubble at X and Y, or beside or below WORDS where it would cover them. */
  moveTo(x: number, y: number, words?: Edges) {
    this.place = { x, y, words };

    const { offsetWidth: width, offsetHeight: height } = this.bubble;
    const half = width / 2;
    const last = innerWidth - half - MARGIN;

    let left = Math.max(half + MARGIN, Math.min(last, x));
    let bottom = y;

    if (words && y - height < words.bottom + GAP && left - half < words.right + GAP) {
      const beside = words.right + GAP + half;

      if (x > words.right && beside <= last) left = beside;
      else bottom = words.bottom + GAP + height;
    }

    this.bubble.style.left = `${left}px`;
    this.bubble.style.top = `${bottom}px`;
  }
}
