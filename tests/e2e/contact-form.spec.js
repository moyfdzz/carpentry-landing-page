import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { site } from "../../src/config/site.js";

const WEB3FORMS = "https://api.web3forms.com/submit";

// No test sends a real message: every request to Web3Forms is answered here, and the build of
// the suite uses a fake key (playwright.config.js).
test.beforeEach(async ({ page }) => {
  page.on("dialog", () => {
    throw new Error("The form must not use alert(), confirm() or prompt().");
  });
  await page.route(WEB3FORMS, (route) =>
    route.fulfill({ json: { success: true } }),
  );
});

/**
 * Opens the contact page and waits until the island runs in the browser.
 * @param {import("@playwright/test").Page} page The page.
 * @param {string} [query] Query of the address, such as `?servicio=…`.
 */
async function open(page, query = "") {
  await page.goto(`/contacto${query}`);
  await expect(page.getByRole("button", { name: "Enviar" })).toBeEnabled();
}

test("the built page has no Web3Forms key in its markup and does not leave the site", async ({
  page,
}) => {
  await open(page);
  const form = page.locator("#contact-form");
  await expect(form).not.toHaveAttribute("action", /web3forms/);
  await expect(form.locator('[name="access_key"]')).toHaveCount(0);
});

test("an empty form shows inline errors and focuses the first one", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Enviar" }).click();
  const name = page.getByLabel("Nombre");
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#name-error")).toHaveText("Escribe tu nombre.");
  await expect(page.locator("#email-error")).toBeVisible();
});

test("the form with errors has no serious or critical axe violations", async ({
  page,
}) => {
  await open(page);
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.locator("#name-error")).toBeVisible();
  // ScrollReveal fades the form in; axe would measure colors halfway through the fade.
  await page.waitForFunction(
    () =>
      document
        .getAnimations()
        .every((a) => a.effect?.getComputedTiming().iterations === Infinity),
    { timeout: 15_000 },
  );
  const results = await new AxeBuilder({ page })
    .include("#contact-form")
    .analyze();
  const serious = results.violations.filter((violation) =>
    ["serious", "critical"].includes(violation.impact ?? ""),
  );
  expect(
    serious.flatMap((violation) =>
      violation.nodes.map(
        (node) => `${violation.id}: ${node.target.join(" ")}`,
      ),
    ),
  ).toEqual([]);
});

test("a service card opens the form with that service picked", async ({
  page,
}) => {
  await page.goto("/");
  const link = page
    .locator("#services .service-card")
    .first()
    .locator('a[href^="/contacto"]');
  const href = await link.getAttribute("href");
  const slug = new URL(href ?? "", "http://x").searchParams.get("servicio");
  await page.goto(href ?? "");
  await expect(page.getByRole("button", { name: "Enviar" })).toBeEnabled();
  await expect(page.getByLabel(/qué servicio/i)).toHaveValue(slug ?? "");
});

test("a valid form is sent as JSON and confirmed in a dialog", async ({
  page,
}) => {
  await open(page, "?servicio=reparacion-de-muebles");
  await page.getByLabel(/cómo prefieres/i).selectOption("whatsapp");
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel(/^Teléfono$/).fill("+52 81 1234 5678");
  await page.getByLabel(/qué tienes en mente/i).fill("Mensaje de prueba.");
  await page.getByLabel(/acepto/i).check();

  const request = page.waitForRequest(WEB3FORMS);
  await page.getByRole("button", { name: "Enviar" }).click();
  const body = (await request).postDataJSON();
  expect(body).toMatchObject({
    access_key: "e2e-test-key",
    name: "Prueba automática",
    phone: "+52 8112345678",
    contact_method: "WhatsApp",
    service: "Reparación de muebles",
    botcheck: false,
  });

  const dialog = page.getByRole("dialog", { name: "¡Mensaje enviado!" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/contacto/);
});

test("a failed send offers WhatsApp", async ({ page }) => {
  await page.unroute(WEB3FORMS);
  await page.route(WEB3FORMS, (route) =>
    route.fulfill({ status: 500, json: { success: false } }),
  );
  await open(page);
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel("Correo electrónico").fill("prueba@example.com");
  await page.getByLabel(/acepto/i).check();
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(
    page.getByRole("status").getByRole("link", { name: /WhatsApp/ }),
  ).toHaveAttribute("href", /^https:\/\/wa\.me\//);
});

test("the form is never sent without consent to the privacy notice", async ({
  page,
}) => {
  /** @type {string[]} */
  const sent = [];
  page.on("request", (request) => {
    if (request.url() === WEB3FORMS) sent.push(request.url());
  });
  await open(page);
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel("Correo electrónico").fill("prueba@example.com");
  await page.getByRole("button", { name: "Enviar" }).click();

  const consent = page.getByLabel(/acepto/i);
  await expect(consent).toBeFocused();
  await expect(consent).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#consent-error")).toHaveText(
    "Para enviar tu mensaje, acepta el aviso de privacidad.",
  );
  expect(sent).toEqual([]);

  const link = page.getByRole("link", { name: /aviso de privacidad completo/ });
  await expect(link).toHaveAttribute("href", "/aviso-de-privacidad");
});

test("the privacy notice page is linked from the footer and names the responsible", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Aviso de privacidad" })
    .click();
  await expect(page).toHaveURL(/\/aviso-de-privacidad$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Aviso de privacidad" }),
  ).toBeVisible();
  await expect(page.getByText(site.privacy.responsible).first()).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "Tus derechos ARCO" }),
  ).toBeVisible();
});
