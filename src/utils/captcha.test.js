import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** @typedef {Window & { hcaptcha?: object, onCaptchaLoad?: () => void }} CaptchaWindow */

const page = /** @type {CaptchaWindow} */ (window);

/**
 * The module, fresh for each test: it remembers that the script was loaded.
 * @returns {Promise<typeof import("./captcha.js")>} The module.
 */
async function freshModule() {
  vi.resetModules();
  return import("./captcha.js");
}

const scripts = () =>
  /** @type {HTMLScriptElement[]} */ ([
    ...document.querySelectorAll("script[src*='hcaptcha']"),
  ]);

beforeEach(() => {
  vi.useFakeTimers();
  document.documentElement.lang = "es";
});

afterEach(() => {
  vi.useRealTimers();
  for (const script of scripts()) script.remove();
  delete page.hcaptcha;
  delete page.onCaptchaLoad;
});

describe("loadCaptcha", () => {
  it("adds hCaptcha's script once, in the language of the page, and waits for it", async () => {
    const { loadCaptcha } = await freshModule();
    expect(scripts()).toHaveLength(0);
    const first = loadCaptcha();
    const second = loadCaptcha();
    expect(second).toBe(first);
    expect(scripts()).toHaveLength(1);

    const url = new URL(scripts()[0].src);
    expect(url.origin + url.pathname).toBe("https://js.hcaptcha.com/1/api.js");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      render: "explicit",
      onload: "onCaptchaLoad",
      hl: "es",
      recaptchacompat: "off",
    });

    const api = { render: vi.fn(), reset: vi.fn() };
    page.hcaptcha = api;
    page.onCaptchaLoad?.();
    await expect(first).resolves.toBe(api);
  });

  it("uses the language of the page without its region", async () => {
    document.documentElement.lang = "es-MX";
    const { loadCaptcha } = await freshModule();
    void loadCaptcha().catch(() => {});
    expect(new URL(scripts()[0].src).searchParams.get("hl")).toBe("es");
  });

  it("fails when the script is blocked, and tries again at the next call", async () => {
    const { loadCaptcha } = await freshModule();
    const first = loadCaptcha();
    scripts()[0].dispatchEvent(new Event("error"));
    await expect(first).rejects.toThrow("blocked");
    expect(scripts()).toHaveLength(0);

    const second = loadCaptcha();
    expect(second).not.toBe(first);
    expect(scripts()).toHaveLength(1);
    page.hcaptcha = { render: vi.fn(), reset: vi.fn() };
    page.onCaptchaLoad?.();
    await expect(second).resolves.toBe(page.hcaptcha);
  });

  it("stops waiting after ten seconds, and a script that arrives late breaks nothing", async () => {
    const { loadCaptcha } = await freshModule();
    const job = loadCaptcha();
    const failure = expect(job).rejects.toThrow("timeout");
    vi.advanceTimersByTime(10_000);
    await failure;
    expect(scripts()).toHaveLength(0);
    expect(() => page.onCaptchaLoad?.()).not.toThrow();
  });
});

describe("captchaSize", () => {
  it("picks the compact widget only where the normal one does not fit", async () => {
    const { captchaSize } = await freshModule();
    expect(captchaSize(280)).toBe("compact");
    expect(captchaSize(302)).toBe("compact");
    expect(captchaSize(303)).toBe("normal");
    expect(captchaSize(600)).toBe("normal");
    // A width that could not be measured is not a narrow one.
    expect(captchaSize(0)).toBe("normal");
  });
});
