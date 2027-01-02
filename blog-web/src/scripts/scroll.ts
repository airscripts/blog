/** What follows the scrolling of a page: the glass of the bar, and the way back to the top, which fills
 * with lava as one goes down. */
export function startScroll() {
  const root = document.documentElement;
  const button = document.querySelector<HTMLElement>(".totop");

  let frame = 0;

  const update = () => {
    frame = 0;

    const room = root.scrollHeight - root.clientHeight;
    const top = root.scrollTop;

    root.toggleAttribute("data-moved", top > 4);
    root.toggleAttribute("data-far", top > innerHeight / 2);
    button?.style.setProperty("--read", String(room > 0 ? Math.min(1, top / room) : 0));
  };

  const plan = () => {
    frame ||= requestAnimationFrame(update);
  };

  addEventListener("scroll", plan, { passive: true });
  addEventListener("resize", plan, { passive: true });
  plan();
}
