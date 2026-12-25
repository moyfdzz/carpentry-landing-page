// The phone menu. While it is open it behaves like a modal dialog: the focus moves into it and
// stays there, the rest of the page is inert, and a link, Escape, the close button or a tap
// outside closes it. From the wide breakpoint the same markup is the menu of the header row.

const OPEN_CLASS = "nav__panel--open";
const FOCUSABLE = "a[href], button:not([disabled])";
// The same breakpoint as the header styles in index.css: in em, so it follows the font size set
// in the browser.
const WIDE = "(min-width: 64em)";

/**
 * Everything on the page that is not the panel or one of its ancestors.
 * @param {Element} panel The menu panel.
 * @returns {Element[]} The elements to switch off while the menu is open.
 */
function outside(panel) {
  /** @type {Element[]} */
  const others = [];
  for (
    let node = panel;
    node.parentElement && node !== document.body;
    node = node.parentElement
  ) {
    for (const sibling of node.parentElement.children) {
      if (
        sibling !== node &&
        !sibling.hasAttribute("inert") &&
        !sibling.hasAttribute("data-menu-backdrop")
      ) {
        others.push(sibling);
      }
    }
  }
  return others;
}

/**
 * Wires the menu inside `root`: a `[data-menu]` panel with a `[data-menu-close]` button, the
 * `[data-menu-open]` button and an optional `[data-menu-backdrop]` behind the panel.
 * @param {ParentNode} [root] Where to look for the menu.
 * @returns {void}
 */
export function initMenu(root = document) {
  /** @type {HTMLElement | null} */
  const panel = root.querySelector("[data-menu]");
  /** @type {HTMLButtonElement | null} */
  const opener = root.querySelector("[data-menu-open]");
  /** @type {HTMLButtonElement | null | undefined} */
  const closer = panel?.querySelector("[data-menu-close]");
  /** @type {HTMLElement | null} */
  const backdrop = root.querySelector("[data-menu-backdrop]");
  if (!panel || !opener || !closer) return;

  /** @type {Element[]} */
  let switchedOff = [];
  const isOpen = () => panel.classList.contains(OPEN_CLASS);

  const open = () => {
    panel.classList.add(OPEN_CLASS);
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", panel.dataset.menuLabel ?? "");
    opener.setAttribute("aria-expanded", "true");
    if (backdrop) backdrop.hidden = false;
    switchedOff = outside(panel);
    for (const element of switchedOff) element.setAttribute("inert", "");
    closer.focus();
  };

  /**
   * Closes the menu.
   * @param {boolean} restoreFocus Whether the focus goes back to the button that opened it.
   */
  const close = (restoreFocus) => {
    if (!isOpen()) return;
    panel.classList.remove(OPEN_CLASS);
    for (const name of ["role", "aria-modal", "aria-label"]) {
      panel.removeAttribute(name);
    }
    opener.setAttribute("aria-expanded", "false");
    if (backdrop) backdrop.hidden = true;
    for (const element of switchedOff) element.removeAttribute("inert");
    switchedOff = [];
    // After the page is on again: an inert button cannot take the focus.
    if (restoreFocus) opener.focus();
  };

  opener.addEventListener("click", open);
  closer.addEventListener("click", () => close(true));
  backdrop?.addEventListener("click", () => close(true));

  panel.addEventListener("click", (event) => {
    const link = /** @type {Element} */ (event.target).closest("a");
    // The same links are the menu of the wide header row, where there is nothing to close.
    if (!link || !isOpen()) return;
    const url = new URL(link.href, window.location.href);
    const samePage = url.pathname === window.location.pathname && url.hash;
    // A link to a section of this page moves the reader there: the focus must not jump back.
    if (samePage) link.blur();
    close(!samePage);
  });

  document.addEventListener("keydown", (event) => {
    if (!isOpen()) return;
    if (event.key === "Escape") {
      close(true);
      return;
    }
    if (event.key !== "Tab") return;
    const items = /** @type {HTMLElement[]} */ ([
      ...panel.querySelectorAll(FOCUSABLE),
    ]);
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    const leaving = event.shiftKey ? active === first : active === last;
    if (leaving || !panel.contains(active)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  });

  // A phone turned sideways can cross into the wide layout with the menu open.
  window.matchMedia?.(WIDE).addEventListener("change", (event) => {
    if (event.matches) close(false);
  });
}
