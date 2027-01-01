/** At most this part of the time goes into pictures, so that a page always has time to answer. */
const SHARE = 0.65;

/** Pictures come more often again only when they would take less than this part. The space between
 * the two keeps the rhythm from changing back and forth. */
const RELAXED = 0.5;

/** How much one measurement counts against all those before it. */
const WEIGHT = 0.1;

/** The longest time between two pictures, in milliseconds: never fewer than 30 in a second. */
const LONGEST = 35;

/** The shortest one: a screen with 240 Hz gets 120 in a second. One with 144 Hz gets them all, because
 * 120 would not fit evenly, and 72 would be a waste. */
const SHORTEST = 6;

/** Most screens have 60 Hz, so that is the guess before any was measured. */
const USUAL = 1000 / 60;

/** The time between two refreshes is the middle one of so many, so that no odd one counts. */
const SAMPLES = 15;

/** A screen whose refreshes differ by more than this part is another one. */
const OTHER = 0.2;

/** Decides which refreshes of the screen get a picture: all of them, or half as many as long as the
 * machine is too slow. So a screen with 120 Hz shows 120 pictures a second, then 60, then 30. An even
 * rhythm looks smoother than a faster one with gaps. */
export class Rhythm {
  /** Each picture stays for so many refreshes. */
  every = 1;

  private refresh = USUAL;
  private readonly gaps: number[] = Array.from({ length: SAMPLES }, () => USUAL);
  private cost = 0;
  /** What was painted since the last refresh, in milliseconds. */
  private filled = 0;
  private waited = 0;
  private before: number | undefined;

  /** Tells whether the refresh at NOW, in milliseconds, gets a picture. */
  isDue(now: number): boolean {
    const gap = now - (this.before ?? now);

    this.measure(gap);
    this.before = now;
    this.filled = 0;
    // A picture that took longer than a refresh made the machine miss some, which count as well.
    this.waited += Math.max(1, Math.round(gap / this.refresh));

    if (this.waited < this.every) return false;

    this.waited = 0;

    return true;
  }

  /** Learns how many milliseconds a picture took. */
  took(cost: number) {
    this.filled = cost;
    this.cost += (cost - this.cost) * WEIGHT;

    const time = this.refresh * this.every;
    const isTooRare = time > LONGEST;
    const canRise = this.every > 1 && time / 2 >= SHORTEST;
    const isTooMuch = this.cost > SHARE * time && time * 2 <= LONGEST;

    if (canRise && (isTooRare || this.cost < (RELAXED * time) / 2)) this.every /= 2;
    else if (isTooMuch || time < SHORTEST) this.every *= 2;
  }

  private measure(gap: number) {
    // After a picture that filled the gap the machine may have been late. Then the screen is as fast as
    // that at least, but it need not be as slow.
    const isLate = this.filled >= RELAXED * gap && gap >= this.refresh;

    if (gap <= 0 || isLate) return;

    this.gaps.push(gap);
    this.gaps.shift();

    const refresh = [...this.gaps].sort((one, other) => one - other)[SAMPLES >> 1]!;

    // What was too much on another screen may fit on this one.
    if (Math.abs(refresh - this.refresh) > OTHER * this.refresh) this.every = 1;

    this.refresh = refresh;
  }
}
