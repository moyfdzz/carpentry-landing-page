import { beforeEach, describe, expect, it } from "vitest";
import { initSkipLink } from "./skipLink.js";

const markup = `
  <a class="skip-link" href="#main">Saltar al contenido</a>
  <main id="main"><button id="inside">Dentro</button></main>
`;

const main = () => /** @type {HTMLElement} */ (document.querySelector("main"));
const link = () =>
  /** @type {HTMLElement} */ (document.querySelector(".skip-link"));

describe("skip link", () => {
  beforeEach(() => {
    document.body.innerHTML = markup;
    initSkipLink();
  });

  it("leaves the content out of the focus until it is used", () => {
    expect(main().hasAttribute("tabindex")).toBe(false);
  });

  it("moves the focus to the content", () => {
    link().click();
    expect(document.activeElement).toBe(main());
  });

  it("takes the focusability away once the focus moves on", () => {
    link().click();
    document.getElementById("inside")?.focus();
    expect(main().hasAttribute("tabindex")).toBe(false);
  });

  it("does nothing without the link or its target", () => {
    document.body.innerHTML = '<a class="skip-link" href="#nada">Saltar</a>';
    expect(() => initSkipLink()).not.toThrow();
    document.body.innerHTML = "";
    expect(() => initSkipLink()).not.toThrow();
  });
});
