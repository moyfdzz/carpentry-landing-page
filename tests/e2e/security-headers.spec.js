import { expect, test } from "@playwright/test";
import { sampleServicePath } from "./service-paths.js";

const PAGES = ["/", "/contacto", "/aviso-de-privacidad", sampleServicePath];
const WEB3FORMS = "https://api.web3forms.com/submit";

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
    expect(policy).toContain("connect-src 'self' https://api.web3forms.com");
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
    expect(policy).toMatch(/script-src 'self'( 'sha256-[^']+')*;/);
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

test("the CSP lets the contact form reach Web3Forms", async ({ page }) => {
  await page.route(WEB3FORMS, (route) =>
    route.fulfill({ json: { success: true } }),
  );
  await page.goto("/contacto");
  const send = page.getByRole("button", { name: "Enviar" });
  await expect(send).toBeEnabled();
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel("Correo electrónico").fill("prueba@example.com");
  await page.getByLabel(/qué tienes en mente/i).fill("Mensaje de prueba.");

  // A request the CSP blocks never reaches the network, so this would time out.
  const request = page.waitForRequest(WEB3FORMS);
  await send.click();
  await request;
  await expect(
    page.getByRole("dialog", { name: "¡Mensaje enviado!" }),
  ).toBeVisible();
  expect(await violations(page)).toEqual([]);
});
