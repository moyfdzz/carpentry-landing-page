// The captcha of the contact form (CLB-49): hCaptcha, the one Web3Forms checks for free. Its
// script is loaded from hCaptcha only when the visitor first touches the form, so the page
// weighs the same until then and the other pages never load it.

// The hCaptcha site key Web3Forms shares with every form of its free plan. It is public (it is
// printed in the Web3Forms documentation and ships in the page) and it is not the access key of
// the form; the secret that goes with it stays at Web3Forms, which checks the answer.
export const CAPTCHA_SITE_KEY = "50b2fe65-b00b-4b9e-ad62-3ba471098be2"; // gitleaks:allow

// Name of the field that carries the answer of the captcha to Web3Forms.
export const CAPTCHA_FIELD = "h-captcha-response";

// The origins hCaptcha asks a Content Security Policy to allow, for scripts, frames, styles and
// requests. Its documentation says not to list single subdomains: they change.
export const CAPTCHA_ORIGINS = /** @type {const} */ ([
  "https://hcaptcha.com",
  "https://*.hcaptcha.com",
]);

const SCRIPT_URL = "https://js.hcaptcha.com/1/api.js";
// Name of the function hCaptcha calls when its script is ready.
const ONLOAD = "onCaptchaLoad";
// How long the script may take before the form stops waiting for it.
const LOAD_TIMEOUT_MS = 10_000;
// Width of the normal widget, in CSS pixels; a narrower form gets the compact one.
const NORMAL_WIDTH = 303;

/**
 * @typedef {object} CaptchaOptions
 * @property {string} sitekey The site key.
 * @property {"normal" | "compact"} size Which of the two sizes to draw.
 * @property {(token: string) => void} callback Called with the answer once the visitor passes.
 * @property {() => void} expired-callback Called when a given answer is too old to send.
 * @property {() => void} chalexpired-callback Called when an open challenge was left too long.
 * @property {(code: string) => void} error-callback Called when the captcha cannot work.
 */

/**
 * @typedef {object} CaptchaApi The part of hCaptcha's `window.hcaptcha` the form uses.
 * @property {(container: HTMLElement, options: CaptchaOptions) => string} render Draws the
 *   widget in the container and returns its id.
 * @property {(widgetId?: string) => void} reset Clears the answer: each one can be sent once.
 */

/** @typedef {Window & { hcaptcha?: CaptchaApi, [ONLOAD]?: () => void }} CaptchaWindow */

/** @type {Promise<CaptchaApi> | null} */
let pending = null;

/**
 * Loads hCaptcha's script, once however many times it is called. After a failure the next call
 * tries again, so a visitor who gets the connection back can still send.
 * @returns {Promise<CaptchaApi>} hCaptcha, ready to draw a widget; rejected if the script is
 *   blocked, fails or takes too long.
 */
export function loadCaptcha() {
  pending ??= new Promise((resolve, reject) => {
    const page = /** @type {CaptchaWindow} */ (window);
    if (page.hcaptcha) {
      resolve(page.hcaptcha);
      return;
    }
    const script = document.createElement("script");
    /** @param {string} reason Why the captcha could not load. */
    const giveUp = (reason) => {
      clearTimeout(timer);
      script.remove();
      // A script that arrives late still calls it: it must stay a function.
      page[ONLOAD] = () => {};
      pending = null;
      reject(new Error(reason));
    };
    const timer = setTimeout(() => giveUp("timeout"), LOAD_TIMEOUT_MS);
    page[ONLOAD] = () => {
      if (!page.hcaptcha) {
        giveUp("no api");
        return;
      }
      clearTimeout(timer);
      resolve(page.hcaptcha);
    };
    // The widget speaks the language of the page, whatever the browser is set to.
    const language = (document.documentElement.lang || "es").split("-")[0];
    const query = new URLSearchParams({
      render: "explicit",
      onload: ONLOAD,
      hl: language,
      // No `grecaptcha` alias and no `g-recaptcha-response` field: nothing here reads them.
      recaptchacompat: "off",
    });
    script.src = `${SCRIPT_URL}?${query}`;
    script.async = true;
    script.addEventListener("error", () => giveUp("blocked"));
    document.head.append(script);
  });
  return pending;
}

/**
 * Picks the size of the widget for the room it has: the normal one does not fit in the form of
 * a 320 px phone and would make the page scroll sideways.
 * @param {number} width Width available for the widget, in CSS pixels; 0 when it is unknown.
 * @returns {"normal" | "compact"} The size to ask hCaptcha for.
 */
export function captchaSize(width) {
  return width > 0 && width < NORMAL_WIDTH ? "compact" : "normal";
}
