/** Each button with an address copies it, and says for a moment whether that worked. */
export function startCopying() {
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
    const name = button.getAttribute("aria-label") ?? "Copy";
    const words = button.querySelector("span");

    button.addEventListener("click", async () => {
      const answer = (await copyText(button.dataset.copy ?? location.href)) ? "Copied" : "Failed";

      button.dataset.copied = answer;
      button.setAttribute("aria-label", answer);
      if (words) words.textContent = answer;

      setTimeout(() => {
        delete button.dataset.copied;
        button.setAttribute("aria-label", name);
        if (words) words.textContent = "Copy";
      }, 2000);
    });
  }
}

/** Whether TEXT is in the clipboard now. Browsers may refuse, and offer the new way only over https. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);

    return true;
  } catch {
    return copyOldWay(text);
  }
}

function copyOldWay(text: string): boolean {
  const field = document.createElement("textarea");
  const before = document.activeElement as HTMLElement | null;

  field.value = text;
  field.style.position = "fixed";
  document.body.append(field);
  field.select();

  const isCopied = document.execCommand("copy");

  field.remove();
  before?.focus();

  return isCopied;
}
