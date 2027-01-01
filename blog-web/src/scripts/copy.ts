/** Each button with an address copies it, and says so for a moment. */
export function startCopying() {
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
    const name = button.getAttribute("aria-label") ?? "Copy";
    const words = button.querySelector("span");

    button.addEventListener("click", async () => {
      await copyText(button.dataset.copy ?? location.href);
      button.dataset.copied = "";
      button.setAttribute("aria-label", "Copied");
      if (words) words.textContent = "Copied";

      setTimeout(() => {
        delete button.dataset.copied;
        button.setAttribute("aria-label", name);
        if (words) words.textContent = "Copy";
      }, 2000);
    });
  }
}

/** Browsers offer the clipboard only over https, and older ones not at all. */
export async function copyText(text: string) {
  if (navigator.clipboard) return navigator.clipboard.writeText(text);

  const field = document.createElement("textarea");
  const before = document.activeElement;

  field.value = text;
  field.style.position = "fixed";
  document.body.append(field);
  field.select();
  document.execCommand("copy");
  field.remove();
  (before as HTMLElement | null)?.focus();
}
