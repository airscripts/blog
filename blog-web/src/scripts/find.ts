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

  const field = form.querySelector<HTMLInputElement>("[name=words]")!;
  const kinds = [...form.querySelectorAll<HTMLInputElement>("[name=kind]")];

  // The addresses of old tags lead here with what to look for, such as #find=dark-souls. The same
  // address brings back what one looked for, after a post was read.
  const read = () => {
    const wanted = new URLSearchParams(location.hash.slice(1));
    const isPlace = location.hash && !wanted.has("find") && !wanted.has("kind");

    // Somebody went to a place on the page, such as its content, and keeps the search.
    if (isPlace) return;

    const kind = kinds.find(({ value }) => value === wanted.get("kind")) ?? kinds[0]!;

    field.value = (wanted.get("find") ?? "").replaceAll("-", " ");
    kind.checked = true;
    show();
  };

  const write = () => {
    const data = new FormData(form);
    const wanted = new URLSearchParams();

    if (data.get("words")) wanted.set("find", String(data.get("words")));
    if (data.get("kind") !== "all") wanted.set("kind", String(data.get("kind")));

    const hash = wanted.size > 0 ? `#${wanted}` : "";

    history.replaceState(history.state, "", `${location.pathname}${hash}`);
  };

  if (location.hash) read();

  // Browsers fill a form again after the page has loaded, and only the address is right.
  addEventListener("pageshow", read);
  addEventListener("hashchange", read);

  form.addEventListener("input", () => {
    show();
    write();
  });

  form.addEventListener("submit", (event) => event.preventDefault());
}
