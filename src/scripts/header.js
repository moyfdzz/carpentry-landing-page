// The fixed header: it gets slimmer once the page is scrolled, and the menu highlight moves to
// the link that was just used (a link to a section does not load a new page).

const ACTIVE_CLASS = "nav__link--active";

/**
 * Wires the header and the highlight of its menu links.
 * @param {ParentNode} [root] Where to look for the header.
 * @returns {void}
 */
export function initHeader(root = document) {
  const header = root.querySelector(".header");
  if (!header) return;

  const update = () => header.classList.toggle("sticky", window.scrollY > 60);
  window.addEventListener("scroll", update, { passive: true });
  update();

  const links = /** @type {NodeListOf<HTMLAnchorElement>} */ (
    header.querySelectorAll(".nav__link")
  );
  for (const link of links) {
    link.addEventListener("click", (event) => {
      // Ctrl, Cmd or Shift open the link elsewhere: this page stays where it is.
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      for (const other of links) {
        other.classList.remove(ACTIVE_CLASS);
        other.removeAttribute("aria-current");
      }
      link.classList.add(ACTIVE_CLASS);
      // Screen readers hear what the highlight shows: a section of this page, or the page.
      link.setAttribute("aria-current", link.hash ? "location" : "page");
    });
  }
}
