import { beforeEach, describe, expect, it, vi } from "vitest";
import { initHeader } from "./header.js";

const markup = `
  <header class="header">
    <a id="home" class="nav__link nav__link--active" href="#top">Inicio</a>
    <a id="about" class="nav__link" href="#about">Nosotros</a>
  </header>
`;

/**
 * Moves the page to a scroll position.
 * @param {number} y Pixels from the top.
 */
function scrollTo(y) {
  vi.stubGlobal("scrollY", y);
  window.dispatchEvent(new Event("scroll"));
}

describe("header", () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = markup;
    initHeader();
  });

  it("gets slimmer after a scroll and grows back at the top", () => {
    const header = document.querySelector(".header");
    scrollTo(61);
    expect(header?.classList.contains("sticky")).toBe(true);
    scrollTo(60);
    expect(header?.classList.contains("sticky")).toBe(false);
  });

  it("moves the highlight to the link that was used", () => {
    document.getElementById("about")?.click();
    const active = [...document.querySelectorAll(".nav__link--active")];
    expect(active.map((link) => link.id)).toEqual(["about"]);
  });

  it("does nothing on a page without the header", () => {
    document.body.innerHTML = "";
    expect(() => initHeader()).not.toThrow();
  });
});
