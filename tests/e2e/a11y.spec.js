import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { notFoundPath } from "./not-found-path.js";
import { sampleServicePath, servicePaths } from "./service-paths.js";
import { captchaCheckbox, mockCaptcha, passCaptcha } from "./captcha-mock.js";

const WEB3FORMS = "https://api.web3forms.com/**";
// WCAG 2.2 AA, plus the axe best practices (heading order, landmarks…).
const TAGS = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
  "best-practice",
];
const pages = [
  { name: "home", path: "/" },
  { name: "contact", path: "/contacto" },
  { name: "privacy", path: "/aviso-de-privacidad" },
  // The keyboard and heading checks are about the template; axe also reads every one below.
  { name: "service", path: sampleServicePath },
  { name: "not found", path: notFoundPath },
];

/**
 * Fails on any axe violation of any impact, naming the elements.
 * @param {import("@playwright/test").Page} page The page in the state to check.
 * @returns {Promise<void>}
 */
async function expectNoViolations(page) {
  // With reduced motion every transition ends at once; wait for the last frame of any of them,
  // so no color is measured halfway.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every((a) => a.effect?.getComputedTiming().iterations === Infinity),
  );
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  expect(
    results.violations.flatMap((violation) =>
      violation.nodes.map(
        (node) =>
          `${violation.id} (${violation.impact}): ${node.target.join(" ")}`,
      ),
    ),
  ).toEqual([]);
}

/**
 * Opens a page with reduced motion and waits until it is ready.
 * @param {import("@playwright/test").Page} page The page.
 * @param {string} path Address to open.
 * @returns {Promise<void>}
 */
async function open(page, path) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

test.describe("axe finds no violations", () => {
  for (const { name, path } of pages) {
    test(`on the ${name} page`, async ({ page }) => {
      await open(page, path);
      await expectNoViolations(page);
    });
  }

  for (const path of servicePaths.filter((p) => p !== sampleServicePath)) {
    test(`on ${path}`, async ({ page }) => {
      await open(page, path);
      await expectNoViolations(page);
    });
  }

  test("with the phone menu open", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await open(page, "/");
    await page.getByRole("button", { name: "Abrir menú" }).click();
    await expect(page.getByRole("dialog", { name: "Menú" })).toBeVisible();
    await expectNoViolations(page);
  });

  test("with every question of the FAQ open", async ({ page }) => {
    await open(page, "/");
    await page
      .locator("#FAQ details")
      .evaluateAll((items) =>
        items.forEach((item) => item.setAttribute("open", "")),
      );
    await expect(page.locator("#FAQ .answer__text").last()).toBeVisible();
    await expectNoViolations(page);
  });

  test("on the form with the captcha, and with its error", async ({ page }) => {
    await mockCaptcha(page);
    await open(page, "/contacto");
    await page.getByLabel(/qué tienes en mente/i).fill("Una mesa de 2 m.");
    await page.getByLabel("Nombre").fill("Prueba automática");
    await page.getByLabel("Correo electrónico").fill("prueba@example.com");
    await expect(captchaCheckbox(page)).toBeVisible();
    await expectNoViolations(page);
    // Sent without ticking the box.
    await page.getByRole("button", { name: "Enviar" }).click();
    await expect(page.getByRole("alert")).toContainText(
      "marca la casilla de verificación",
    );
    await expectNoViolations(page);
  });

  test("on the form when the captcha cannot load", async ({ page }) => {
    await mockCaptcha(page, { blocked: true });
    await open(page, "/contacto");
    await page.getByLabel(/qué tienes en mente/i).fill("Una mesa de 2 m.");
    await page.getByLabel("Nombre").fill("Prueba automática");
    await page.getByLabel("Correo electrónico").fill("prueba@example.com");
    await page.getByRole("button", { name: "Enviar" }).click();
    await expect(
      page.getByRole("status").getByRole("link", { name: /WhatsApp/ }),
    ).toBeVisible();
    await expectNoViolations(page);
  });

  test("on the form with errors", async ({ page }) => {
    await open(page, "/contacto");
    await page.getByRole("button", { name: "Enviar" }).click();
    await expect(page.locator("#name-error")).toBeVisible();
    await expectNoViolations(page);
  });

  for (const { state, status, success } of [
    { state: "after a failed send", status: 500, success: false },
    { state: "with the success dialog", status: 200, success: true },
  ]) {
    test(`on the form ${state}`, async ({ page }) => {
      // No test ever sends a real message.
      await mockCaptcha(page);
      await page.route(WEB3FORMS, (route) =>
        route.fulfill({ status, json: { success } }),
      );
      await open(page, "/contacto");
      await page.getByLabel(/qué tienes en mente/i).fill("Una mesa de 2 m.");
      await page.getByLabel("Nombre").fill("Prueba automática");
      await page.getByLabel("Correo electrónico").fill("prueba@example.com");
      await passCaptcha(page);
      await page.getByRole("button", { name: "Enviar" }).click();
      await expect(
        success
          ? page.getByRole("dialog", { name: "¡Mensaje enviado!" })
          : page.getByRole("status").getByRole("link", { name: /WhatsApp/ }),
      ).toBeVisible();
      await expectNoViolations(page);
    });
  }

  test("on the form while it sends", async ({ page }) => {
    // Web3Forms never answers, so the form stays locked. No test ever sends a real message.
    await mockCaptcha(page);
    await page.route(WEB3FORMS, () => {});
    await open(page, "/contacto");
    await page.getByLabel(/qué tienes en mente/i).fill("Una mesa de 2 m.");
    await page.getByLabel("Nombre").fill("Prueba automática");
    await page.getByLabel("Correo electrónico").fill("prueba@example.com");
    await passCaptcha(page);
    await page.getByRole("button", { name: "Enviar" }).click();
    await expect(
      page.getByRole("button", { name: "Enviando…" }),
    ).toBeDisabled();
    await expect(page.getByLabel("Nombre")).toBeDisabled();
    await expectNoViolations(page);
  });

  test("on the form after a send with no answer", async ({ page }) => {
    // The clock of the page is ours, so the test does not wait for the form to give up.
    await page.clock.install();
    await mockCaptcha(page);
    await page.route(WEB3FORMS, () => {});
    await open(page, "/contacto");
    await page.getByLabel(/qué tienes en mente/i).fill("Una mesa de 2 m.");
    await page.getByLabel("Nombre").fill("Prueba automática");
    await page.getByLabel("Correo electrónico").fill("prueba@example.com");
    await passCaptcha(page);
    await page.getByRole("button", { name: "Enviar" }).click();
    await expect(
      page.getByRole("button", { name: "Enviando…" }),
    ).toBeDisabled();
    await page.clock.fastForward(15_000);
    const message = page.getByRole("status").locator("p");
    await expect(message).toContainText("no sabemos si tu mensaje llegó");
    await expect(message).toBeFocused();
    await expectNoViolations(page);
  });
});

test.describe("headings", () => {
  for (const { name, path } of pages) {
    test(`the ${name} page never skips a level`, async ({ page }) => {
      await page.goto(path);
      const levels = await page
        .locator("h1, h2, h3, h4, h5, h6")
        .evaluateAll((all) => all.map((h) => Number(h.tagName[1])));
      expect(levels[0]).toBe(1);
      const jumps = levels.filter(
        (level, index) => index > 0 && level > levels[index - 1] + 1,
      );
      expect(jumps).toEqual([]);
    });
  }
});

test.describe("keyboard", () => {
  test("a click on the content draws no focus ring around it", async ({
    page,
  }) => {
    await page.goto("/aviso-de-privacidad");
    await page.locator(".privacy__section p").first().click();
    await page.keyboard.press("ArrowDown");
    const ring = await page
      .locator("main")
      .evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(ring).toBe("none");
  });

  for (const { name, path } of pages) {
    test(`the first Tab of the ${name} page skips to the content`, async ({
      page,
    }) => {
      await page.goto(path);
      const skip = page.getByRole("link", { name: "Saltar al contenido" });
      await expect(skip).not.toBeInViewport();
      await page.keyboard.press("Tab");
      await expect(skip).toBeFocused();
      await expect(skip).toBeInViewport();
      await page.keyboard.press("Enter");
      await expect(page.locator("main")).toBeFocused();
      // The next stop is inside the content, past the whole header.
      await page.keyboard.press("Tab");
      expect(
        await page.evaluate(
          () => !!document.activeElement?.closest("main, .callout"),
        ),
      ).toBe(true);
    });

    test(`no focused element of the ${name} page hides under the header`, async ({
      page,
    }) => {
      await open(page, path);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      /** @type {string[]} */
      const hidden = [];
      // Backwards from the end: the browser scrolls each element in from the top.
      for (let step = 0; step < 80; step += 1) {
        await page.keyboard.press("Shift+Tab");
        const covered = await page.evaluate(() => {
          const element = document.activeElement;
          const header = document.querySelector("header");
          if (!element || element === document.body || !header) return null;
          if (header.contains(element) || element.matches(".skip-link")) {
            return null;
          }
          return element.getBoundingClientRect().top <
            header.getBoundingClientRect().bottom - 1
            ? `${element.tagName} ${(element.textContent ?? "").trim().slice(0, 40)}`
            : null;
        });
        if (covered) hidden.push(covered);
      }
      expect(hidden).toEqual([]);
    });
  }
});
