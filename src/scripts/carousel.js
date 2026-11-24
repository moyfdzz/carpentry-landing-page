// Previous/next buttons for the CSS scroll-snap carousels. The track scrolls on its own (touch,
// trackpad, keyboard focus); the buttons move it one card at a time. At each end a button is
// marked aria-disabled instead of disabled, so a keyboard user who is on it keeps the focus.

/**
 * Distance between the start of two cards of a track.
 * @param {HTMLElement} track The scrolling list.
 * @returns {number} Pixels to move for one card.
 */
function cardStep(track) {
  const card = track.firstElementChild;
  if (!card) return track.clientWidth;
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  return card.getBoundingClientRect().width + gap;
}

/**
 * Wires every `[data-carousel]` inside `root`: it needs a `[data-carousel-track]` and two
 * buttons, `[data-carousel-prev]` and `[data-carousel-next]`.
 * @param {ParentNode} [root] Where to look for carousels.
 * @returns {void}
 */
export function initCarousels(root = document) {
  for (const carousel of root.querySelectorAll("[data-carousel]")) {
    /** @type {HTMLElement | null} */
    const track = carousel.querySelector("[data-carousel-track]");
    /** @type {HTMLButtonElement | null} */
    const prev = carousel.querySelector("[data-carousel-prev]");
    /** @type {HTMLButtonElement | null} */
    const next = carousel.querySelector("[data-carousel-next]");
    if (!track || !prev || !next) continue;

    const atStart = () => track.scrollLeft <= 1;
    const atEnd = () =>
      track.scrollLeft >= track.scrollWidth - track.clientWidth - 1;

    const update = () => {
      prev.setAttribute("aria-disabled", String(atStart()));
      next.setAttribute("aria-disabled", String(atEnd()));
    };

    /**
     * Goes to the card before or after the one the track is closest to, so two quick clicks
     * land two cards away even while the first smooth scroll is still running.
     * @param {number} direction -1 for back, 1 for forward.
     */
    const move = (direction) => {
      if (direction < 0 ? atStart() : atEnd()) return;
      const step = cardStep(track);
      const index = Math.round(track.scrollLeft / step) + direction;
      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      track.scrollTo({
        left: Math.max(0, index * step),
        behavior: reduce ? "auto" : "smooth",
      });
    };

    prev.addEventListener("click", () => move(-1));
    next.addEventListener("click", () => move(1));
    track.addEventListener("scroll", update, { passive: true });
    // ResizeObserver also sees late fonts or images that change the track; jsdom lacks it.
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(update).observe(track);
    } else {
      window.addEventListener("resize", update);
    }
    update();
  }
}
