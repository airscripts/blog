/** Shows only the posts of the archive that fit the words and the kind. */
export function startFind() {
  const form = document.querySelector<HTMLFormElement>("#find");
  const found = document.querySelector<HTMLElement>("#found");
  const nothing = document.querySelector<HTMLElement>("#nothing");

  if (!form || !found || !nothing) return;

  const posts = [...document.querySelectorAll<HTMLElement>("[data-words]")];
  const years = [...document.querySelectorAll<HTMLElement>("[data-year]")];

  const show = () => {
    const data = new FormData(form);
    const kind = String(data.get("kind"));
    const words = String(data.get("words"))
      .toLowerCase()
      .split(/[\s-]+/)
      .filter(Boolean);

    let count = 0;

    for (const post of posts) {
      const fits =
        (kind === "all" || post.dataset.kind === kind) &&
        words.every((word) => post.dataset.words!.includes(word));

      post.hidden = !fits;
      if (fits) count += 1;
    }

    for (const year of years) year.hidden = !year.querySelector("[data-words]:not([hidden])");

    nothing.hidden = count > 0;
    found.textContent = count === 1 ? "1 post" : `${count} posts`;
  };

  // The addresses of old tags lead here with what to look for, such as #find=dark-souls.
  const wanted = new URLSearchParams(location.hash.slice(1)).get("find");

  if (wanted) {
    form.querySelector<HTMLInputElement>("[name=words]")!.value = wanted.replaceAll("-", " ");
    show();
  }

  form.addEventListener("input", show);
  form.addEventListener("submit", (event) => event.preventDefault());
}
