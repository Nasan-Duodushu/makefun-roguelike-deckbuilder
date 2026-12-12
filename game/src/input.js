// input.js — mouse (click delegation on data-act) and keyboard shortcuts.

export function attachInput(root, dispatch) {
  root.addEventListener("click", (event) => {
    const el = event.target.closest("[data-act]");
    if (!el || el.disabled) return;
    dispatch(el.dataset.act, el.dataset.idx !== undefined ? Number(el.dataset.idx) : null);
  });

  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key >= "1" && key <= "9") dispatch("key-card", Number(key) - 1);
    else if (key === "e" || key === " ") { event.preventDefault(); dispatch("end-turn"); }
    else if (key === "h") dispatch("help");
    else if (key === "m") dispatch("mute");
    else if (key === "p") dispatch("pause");
    else if (key === "r") dispatch("restart");
    else if (key === "escape") dispatch("escape");
    else if (key === "enter") dispatch("confirm");
  });
}
