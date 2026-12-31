import { expect } from "@playwright/test";

// A stand-in for hCaptcha (CLB-49). No test may reach the real one: it would count against the
// key Web3Forms shares, and it refuses to run on localhost anyway. Like the real one, the
// stand-in is a script of js.hcaptcha.com that draws a frame of another hCaptcha address with a
// checkbox in it and calls hCaptcha, so the Content Security Policy of the page is put to the
// same test.
const SCRIPT = "https://js.hcaptcha.com/1/api.js**";
const FRAME = "https://newassets.hcaptcha.com/mock/checkbox.html";
const CALL = "https://api.hcaptcha.com/mock/checksiteconfig";

/**
 * The script the page gets in place of hCaptcha's. It runs in the page.
 * @param {string} frameUrl Address of the frame with the checkbox.
 * @param {string} callUrl Address the script calls, as hCaptcha calls its own server.
 */
function standIn(frameUrl, callUrl) {
  /** @type {(Record<string, (value?: string) => void> & { size?: string }) | undefined} */
  let asked;
  let answers = 0;
  /** @type {HTMLIFrameElement | undefined} */
  let frame;
  const draw = () => {
    frame?.remove();
    frame = document.createElement("iframe");
    frame.src = frameUrl;
    frame.title = "Widget que contiene una casilla de verificación de hCaptcha";
    // The two sizes of the real widget.
    frame.width = asked?.size === "compact" ? "164" : "303";
    frame.height = asked?.size === "compact" ? "144" : "78";
    frame.style.border = "0";
    return frame;
  };
  /** @type {HTMLElement | undefined} */
  let box;
  window.addEventListener("message", (event) => {
    if (event.source !== frame?.contentWindow) return;
    if (event.data === "captcha-passed")
      asked?.callback(`mock-token-${++answers}`);
    if (event.data === "captcha-expired") asked?.["expired-callback"]();
  });
  Object.assign(window, {
    hcaptcha: {
      /**
       * @param {HTMLElement} container Where to draw.
       * @param {Record<string, (value?: string) => void>} options What the form asked for.
       * @returns {string} The id of the widget.
       */
      render(container, options) {
        box = container;
        asked = options;
        box.append(draw());
        void fetch(callUrl).catch(() => {});
        return "mock-widget";
      },
      reset() {
        // A new, unticked checkbox, as after a real reset.
        box?.append(draw());
      },
    },
  });
  const onload = new URL(
    /** @type {HTMLScriptElement} */ (document.currentScript).src,
  ).searchParams.get("onload");
  /** @type {Record<string, () => void>} */ (/** @type {unknown} */ (window))[
    onload ?? ""
  ]?.();
}

const CHECKBOX_PAGE = `<!doctype html>
<html lang="es">
  <head><title>hCaptcha</title></head>
  <body style="margin:0;font:16px sans-serif">
    <!-- A named region, not a second main: axe reads the frame as part of the page. -->
    <div role="region" aria-label="hCaptcha">
      <label style="display:flex;align-items:center;gap:12px;min-height:76px;padding:0 12px">
        <input type="checkbox" id="checkbox" style="width:28px;height:28px"
          onchange="parent.postMessage(this.checked ? 'captcha-passed' : 'captcha-expired', '*')">
        Soy humano
      </label>
    </div>
  </body>
</html>`;

/**
 * Answers for hCaptcha in a page, so the form can load its captcha without leaving this
 * computer. Call it before the page opens.
 * @param {import("@playwright/test").Page} page The page.
 * @param {object} [options] How the stand-in behaves.
 * @param {boolean} [options.blocked] True to refuse the script, as a blocker would.
 * @returns {Promise<{ scripts: () => number }>} `scripts()` counts the times the page asked
 *   for hCaptcha's script.
 */
export async function mockCaptcha(page, { blocked = false } = {}) {
  let scripts = 0;
  await page.route(SCRIPT, (route) => {
    scripts += 1;
    return blocked
      ? route.abort("blockedbyclient")
      : route.fulfill({
          contentType: "text/javascript",
          body: `(${standIn})(${JSON.stringify(FRAME)}, ${JSON.stringify(CALL)});`,
        });
  });
  await page.route(FRAME, (route) =>
    route.fulfill({ contentType: "text/html", body: CHECKBOX_PAGE }),
  );
  await page.route(CALL, (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: { pass: true },
    }),
  );
  return { scripts: () => scripts };
}

/**
 * The checkbox of the captcha, inside its frame.
 * @param {import("@playwright/test").Page} page The page.
 * @returns {import("@playwright/test").Locator} The checkbox.
 */
export function captchaCheckbox(page) {
  return page
    .locator("#contact-form .cf__captcha iframe")
    .last()
    .contentFrame()
    .getByRole("checkbox", { name: "Soy humano" });
}

/**
 * Ticks the checkbox of the captcha, as a visitor who passes it. The form must have been
 * touched first: the captcha is not in the page before that.
 * @param {import("@playwright/test").Page} page The page.
 */
export async function passCaptcha(page) {
  const checkbox = captchaCheckbox(page);
  // The page may still be scrolling, smoothly, to the captcha or to a message (the form does
  // that after a send), and a click in the middle of it lands somewhere else: wait until the
  // page is still, then try until the box is ticked.
  await expect
    .poll(async () => {
      const before = await page.evaluate(() => window.scrollY);
      await page.waitForTimeout(150);
      return (await page.evaluate(() => window.scrollY)) === before;
    })
    .toBe(true);
  await expect(async () => {
    await checkbox.check({ timeout: 2_000 });
  }).toPass();
  await expect(checkbox).toBeChecked();
}
