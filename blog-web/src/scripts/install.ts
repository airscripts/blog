/** What browsers send when the site can be installed. TypeScript does not know it, because only some do. */
interface InstallEvent extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Shows the button that installs the site, only where the browser can do that and has not done it
 * yet. The banner of the browser is left alone. */
export function startInstall() {
  const button = document.querySelector<HTMLButtonElement>("[data-install]");

  if (!button) return;

  let offer: InstallEvent | undefined;

  const hide = () => {
    // Whoever uses the keyboard keeps their place at the end of the page.
    if (button === document.activeElement) {
      button.closest("footer")?.querySelector<HTMLElement>("a")?.focus();
    }

    button.hidden = true;
  };

  addEventListener("beforeinstallprompt", (event) => {
    offer = event as InstallEvent;
    button.hidden = false;
  });

  addEventListener("appinstalled", hide);

  button.addEventListener("click", async () => {
    // Each offer can be used once. Whoever says no gets the button back with the next one.
    const current = offer;

    offer = undefined;

    try {
      await current?.prompt();
    } catch {
      // The browser took its offer back, and may make another one.
    }

    if (!offer) hide();
  });
}
