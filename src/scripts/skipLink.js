// The "skip to content" link. Its target takes the keyboard focus in every browser, and is
// focusable only meanwhile: a focusable <main> would also take the focus from a mouse click and
// then draw a focus ring around the whole page.

/**
 * Wires the skip link inside `root`.
 * @param {ParentNode} [root] Where to look for the link.
 * @returns {void}
 */
export function initSkipLink(root = document) {
  /** @type {HTMLAnchorElement | null} */
  const link = root.querySelector(".skip-link");
  if (!link) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;

  link.addEventListener("click", () => {
    target.setAttribute("tabindex", "-1");
    target.focus();
    target.addEventListener("blur", () => target.removeAttribute("tabindex"), {
      once: true,
    });
  });
}
