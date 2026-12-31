import { expect, test } from "@playwright/test";
import { notFoundPath } from "./not-found-path.js";
import { sampleServicePath } from "./service-paths.js";
import { mockCaptcha, passCaptcha } from "./captcha-mock.js";
import { CAPTCHA_ORIGINS } from "../../src/utils/captcha.js";

const PAGES = [
  "/",
  "/contacto",
  "/aviso-de-privacidad",
  sampleServicePath,
  notFoundPath,
];
const WEB3FORMS = "https://api.web3forms.com/submit";
const CAPTCHA = [...CAPTCHA_ORIGINS];

// Collects every CSP violation of the page, from both the <meta> policy and the header.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    /** @type {string[]} */
    const violations = [];
    Object.assign(window, { cspViolations: violations });
    document.addEventListener("securitypolicyviolation", (event) => {
      violations.push(
        `${event.effectiveDirective} blocked ${event.blockedURI || "inline"}`,
      );
    });
  });
});

/**
 * Returns the CSP violations the page has reported so far.
 * @param {import("@playwright/test").Page} page The page.
 * @returns {Promise<string[]>} One line per violation.
 */
function violations(page) {
  return page.evaluate(
    () =>
      /** @type {Window & { cspViolations?: string[] }} */ (window)
        .cspViolations ?? ["collector missing"],
  );
}

for (const path of PAGES) {
  test(`${path} sends the security headers`, async ({ page }) => {
    const response = await page.goto(path);
    const headers = response?.headers() ?? {};
    const policy = headers["content-security-policy"] ?? "";
    expect(policy).toContain("frame-ancestors 'none'");
    // hCaptcha is named here for every page: the page policy is the one that keeps it to
    // /contacto (next test).
    expect(policy).toContain(
      `connect-src 'self' https://api.web3forms.com ${CAPTCHA.join(" ")}`,
    );
    // Without Astro's hashes, these would block its inline scripts and styles.
    expect(policy).not.toMatch(/(default|script|style)-src/);
    expect(headers["strict-transport-security"]).toMatch(/max-age=\d{7,}/);
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["permissions-policy"]).toContain("camera=()");
  });

  test(`${path} has a strict page CSP and breaks none of its rules`, async ({
    page,
  }) => {
    await page.goto(path);
    const policy = await page
      .locator('meta[http-equiv="content-security-policy"]')
      .getAttribute("content");
    expect(policy).toContain("default-src 'self'");
    // The site itself, Cloudflare Web Analytics and the hashes of Astro's inline code only;
    // on the contact page, hCaptcha too, for the captcha of the form (CLB-49).
    const scripts = (policy?.match(/script-src ([^;]*);/)?.[1] ?? "")
      .split(" ")
      .filter((source) => !source.startsWith("'sha256-"));
    expect(scripts.sort()).toEqual(
      [
        "'self'",
        "https://static.cloudflareinsights.com",
        ...(path === "/contacto" ? CAPTCHA : []),
      ].sort(),
    );
    if (path === "/contacto") {
      expect(policy).toContain(`frame-src ${CAPTCHA.join(" ")}`);
      expect(policy).toContain(
        `connect-src 'self' https://api.web3forms.com ${CAPTCHA.join(" ")}`,
      );
      expect(policy).toMatch(
        new RegExp(
          `style-src 'self' ${CAPTCHA.join(" ").replaceAll("*", "\\*")}`,
        ),
      );
    } else {
      // No other page lets hCaptcha in.
      expect(policy).not.toContain("hcaptcha");
    }
    expect(policy).not.toContain("unsafe-inline");
    expect(policy).not.toContain("unsafe-eval");
    // Scroll down step by step so every lazy image and the carousel come into view and run.
    const height = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < height; y += 500) {
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(50);
    }
    await page.waitForLoadState("networkidle");
    expect(await violations(page)).toEqual([]);
  });
}

test("the CSP lets Cloudflare Web Analytics run and report", async ({
  page,
}) => {
  // Cloudflare adds the script only on the live domain, so the test adds it the same way and
  // answers for it: nothing leaves this computer.
  await page.route("https://static.cloudflareinsights.com/**", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      headers: { "access-control-allow-origin": "*" },
      body: 'fetch("/cdn-cgi/rum", { method: "POST" });',
    }),
  );
  await page.route("**/cdn-cgi/rum", (route) => route.fulfill({ status: 204 }));
  await page.goto("/");
  // A request the CSP blocks never reaches the network, so this would time out.
  const report = page.waitForRequest("**/cdn-cgi/rum");
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.type = "module";
    script.crossOrigin = "anonymous";
    // The address Cloudflare uses has the version after the file name.
    script.src =
      "https://static.cloudflareinsights.com/beacon.min.js/vtest0123";
    document.body.append(script);
  });
  await report;
  expect(await violations(page)).toEqual([]);
});

test("the CSP lets the contact form load its captcha and reach Web3Forms", async ({
  page,
}) => {
  await mockCaptcha(page);
  // The stand-in calls hCaptcha as the real script does: blocked, it would never get here.
  const call = page.waitForRequest("https://api.hcaptcha.com/**");
  await page.route(WEB3FORMS, (route) =>
    route.fulfill({ json: { success: true } }),
  );
  await page.goto("/contacto");
  const send = page.getByRole("button", { name: "Enviar" });
  await expect(send).toBeEnabled();
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel("Correo electrónico").fill("prueba@example.com");
  await page.getByLabel(/qué tienes en mente/i).fill("Mensaje de prueba.");
  await call;

  // A request the CSP blocks never reaches the network, so this would time out.
  await passCaptcha(page);
  const request = page.waitForRequest(WEB3FORMS);
  await send.click();
  await request;
  await expect(
    page.getByRole("dialog", { name: "¡Mensaje enviado!" }),
  ).toBeVisible();
  expect(await violations(page)).toEqual([]);
});
