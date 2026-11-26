import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initMenu } from "./menu.js";

// The same hooks as Header.astro, inside a page with content around the header.
const markup = `
  <a id="skip" href="#main">Saltar</a>
  <header>
    <a id="logo" href="/">Logo</a>
    <nav>
      <div data-menu-backdrop hidden></div>
      <div data-menu data-menu-label="Menú">
        <button id="close" data-menu-close>Cerrar</button>
        <ul>
          <li><a id="first" href="/otra">Otra página</a></li>
          <li><a id="last" href="#seccion">Sección</a></li>
        </ul>
      </div>
    </nav>
    <button id="open" data-menu-open aria-expanded="false">Abrir</button>
  </header>
  <main id="main"><button id="page">En la página</button></main>
`;

/**
 * An element of the test page by its id.
 * @param {string} id The id.
 * @returns {HTMLElement} The element.
 */
const byId = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/**
 * The first element that matches a selector.
 * @param {string} selector CSS selector.
 * @returns {HTMLElement} The element.
 */
const one = (selector) =>
  /** @type {HTMLElement} */ (document.querySelector(selector));

/**
 * Presses a key on the focused element.
 * @param {string} key Key name.
 * @param {boolean} [shiftKey] Whether Shift is held.
 * @returns {KeyboardEvent} The event, to see whether it was cancelled.
 */
function press(key, shiftKey = false) {
  const event = new KeyboardEvent("keydown", {
    key,
    shiftKey,
    bubbles: true,
    cancelable: true,
  });
  (document.activeElement ?? document.body).dispatchEvent(event);
  return event;
}

const panel = () => one("[data-menu]");
const isOpen = () => panel().classList.contains("nav__panel--open");
const inert = () =>
  [...document.querySelectorAll("[inert]")].map(
    (element) => element.id || element.tagName,
  );

describe("phone menu", () => {
  /** @type {((event: { matches: boolean }) => void)[]} */
  let wideListeners = [];
  /** @type {AbortController} */
  let documentListeners;

  beforeEach(() => {
    document.body.innerHTML = markup;
    wideListeners = [];
    vi.stubGlobal("matchMedia", () => ({
      addEventListener: (
        /** @type {string} */ _type,
        /** @type {(event: { matches: boolean }) => void} */ listener,
      ) => wideListeners.push(listener),
    }));
    // The menu listens on the document, which outlives each test: take its listeners off again.
    documentListeners = new AbortController();
    const add = document.addEventListener.bind(document);
    vi.spyOn(document, "addEventListener").mockImplementation(
      (type, listener) =>
        add(type, listener, { signal: documentListeners.signal }),
    );
    initMenu();
  });

  afterEach(() => {
    documentListeners.abort();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("opens as a modal dialog with the focus on the close button", () => {
    byId("open").click();
    expect(isOpen()).toBe(true);
    expect(panel().getAttribute("role")).toBe("dialog");
    expect(panel().getAttribute("aria-modal")).toBe("true");
    expect(panel().getAttribute("aria-label")).toBe("Menú");
    expect(byId("open").getAttribute("aria-expanded")).toBe("true");
    expect(one("[data-menu-backdrop]").hidden).toBe(false);
    expect(document.activeElement).toBe(byId("close"));
  });

  it("switches off the rest of the page and nothing of the menu", () => {
    byId("open").click();
    expect(inert()).toEqual(["skip", "logo", "open", "main"]);
  });

  it("closes with its button and gives the focus back", () => {
    byId("open").click();
    byId("close").click();
    expect(isOpen()).toBe(false);
    expect(panel().hasAttribute("role")).toBe(false);
    expect(byId("open").getAttribute("aria-expanded")).toBe("false");
    expect(one("[data-menu-backdrop]").hidden).toBe(true);
    expect(inert()).toEqual([]);
    expect(document.activeElement).toBe(byId("open"));
  });

  it("closes with Escape", () => {
    byId("open").click();
    press("Escape");
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(byId("open"));
  });

  it("closes with a tap outside", () => {
    byId("open").click();
    one("[data-menu-backdrop]").click();
    expect(isOpen()).toBe(false);
  });

  it("closes on a link to a section without pulling the focus back", () => {
    byId("open").click();
    byId("last").focus();
    byId("last").click();
    expect(isOpen()).toBe(false);
    expect(inert()).toEqual([]);
    expect(document.activeElement).not.toBe(byId("open"));
  });

  it("leaves the focus of a link alone while the menu is closed", () => {
    byId("last").focus();
    byId("last").click();
    expect(document.activeElement).toBe(byId("last"));
  });

  it("closes on a link to another page", () => {
    byId("open").click();
    // jsdom cannot navigate.
    byId("first").addEventListener("click", (event) => event.preventDefault());
    byId("first").click();
    expect(isOpen()).toBe(false);
  });

  it("keeps the Tab key inside, in both directions", () => {
    byId("open").click();
    byId("last").focus();
    expect(press("Tab").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(byId("close"));
    expect(press("Tab", true).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(byId("last"));
  });

  it("leaves the Tab key alone between two items and while closed", () => {
    expect(press("Tab").defaultPrevented).toBe(false);
    byId("open").click();
    byId("first").focus();
    expect(press("Tab").defaultPrevented).toBe(false);
  });

  it("closes when the screen becomes wide", () => {
    byId("open").click();
    for (const listener of wideListeners) listener({ matches: true });
    expect(isOpen()).toBe(false);
    expect(inert()).toEqual([]);
  });

  it("leaves alone an element that was already inert", () => {
    byId("main").setAttribute("inert", "");
    byId("open").click();
    byId("close").click();
    expect(inert()).toEqual(["main"]);
  });

  it("does nothing on a page without the menu", () => {
    document.body.innerHTML = "<p>Sin menú</p>";
    expect(() => initMenu()).not.toThrow();
  });
});
