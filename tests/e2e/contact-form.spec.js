import { expect, test } from "@playwright/test";
import { site } from "../../src/config/site.js";
import { es } from "../../src/copy/es.js";
import { captchaCheckbox, mockCaptcha, passCaptcha } from "./captcha-mock.js";

const WEB3FORMS = "https://api.web3forms.com/submit";

// No test sends a real message: every request to Web3Forms is answered here, and the build of
// the suite uses a fake key (playwright.config.js). hCaptcha is answered here too.
test.beforeEach(async ({ page }) => {
  await mockCaptcha(page);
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

  await passCaptcha(page);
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
    "h-captcha-response": "mock-token-1",
  });

  const dialog = page.getByRole("dialog", { name: "¡Mensaje enviado!" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/\/contacto/);
});

test("the focus goes back to the field after a send with the Enter key", async ({
  page,
}) => {
  await open(page);
  await page.getByLabel(/qué tienes en mente/i).fill("Una mesa de 2 m.");
  await page.getByLabel("Nombre").fill("Prueba automática");
  const email = page.getByLabel("Correo electrónico");
  await email.fill("prueba@example.com");
  await passCaptcha(page);
  // The field is locked while the form sends, so it loses the focus.
  await email.press("Enter");
  const dialog = page.getByRole("dialog", { name: "¡Mensaje enviado!" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(email).toBeFocused();
});

test("a failed send offers WhatsApp", async ({ page }) => {
  await page.unroute(WEB3FORMS);
  await page.route(WEB3FORMS, (route) =>
    route.fulfill({ status: 500, json: { success: false } }),
  );
  await open(page);
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel("Correo electrónico").fill("prueba@example.com");
  await page.getByLabel(/qué tienes en mente/i).fill("Una mesa de 2 m.");
  await passCaptcha(page);
  await page.getByRole("button", { name: "Enviar" }).click();
  const message = page.getByRole("status").locator("p");
  await expect(message).toContainText("No pudimos enviar tu mensaje.");
  // The message is under the button: it takes the focus and comes into view.
  await expect(message).toBeFocused();
  await expect(message).toBeInViewport({ ratio: 1 });
  // Nothing was lost, and the fields can be used again.
  await expect(page.getByLabel("Nombre")).toHaveValue("Prueba automática");
  await expect(page.getByLabel("Nombre")).toBeEnabled();
  await expect(page.getByRole("button", { name: "Enviar" })).toBeEnabled();

  // WhatsApp opens with what the visitor already wrote.
  const href = await message
    .getByRole("link", { name: /WhatsApp/ })
    .getAttribute("href");
  const url = new URL(href ?? "");
  expect(url.origin + url.pathname).toBe(`https://wa.me/${site.whatsapp}`);
  const text = url.searchParams.get("text") ?? "";
  expect(text).toContain("Nombre: Prueba automática");
  expect(text).toContain("Correo: prueba@example.com");
  expect(text).toContain("Mensaje: Una mesa de 2 m.");
});

test("the fields and the button are locked while the form sends", async ({
  page,
}) => {
  /** @type {() => void} */
  let answer = () => {};
  const held = new Promise((resolve) => (answer = () => resolve(undefined)));
  await page.unroute(WEB3FORMS);
  await page.route(WEB3FORMS, async (route) => {
    await held;
    await route.fulfill({ json: { success: true } });
  });
  await open(page);
  await page.getByLabel(/qué tienes en mente/i).fill("Una mesa de 2 m.");
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel("Correo electrónico").fill("prueba@example.com");
  await passCaptcha(page);
  await page.getByRole("button", { name: "Enviar" }).click();

  await expect(page.getByRole("button", { name: "Enviando…" })).toBeDisabled();
  for (const id of [
    "name",
    "contact-method",
    "email",
    "phone",
    "service",
    "message",
  ]) {
    await expect(page.locator(`#${id}`)).toBeDisabled();
  }

  answer();
  await expect(
    page.getByRole("dialog", { name: "¡Mensaje enviado!" }),
  ).toBeVisible();
});

test("a send with no answer gives up and says the message may have arrived", async ({
  page,
}) => {
  // The clock of the page is ours, so the test does not wait the 15 seconds.
  await page.clock.install();
  await page.unroute(WEB3FORMS);
  // Web3Forms never answers.
  await page.route(WEB3FORMS, () => {});
  await open(page);
  await page.getByLabel(/qué tienes en mente/i).fill("Una mesa de 2 m.");
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel("Correo electrónico").fill("prueba@example.com");
  await passCaptcha(page);
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByRole("button", { name: "Enviando…" })).toBeDisabled();

  await page.clock.fastForward(14_000);
  await expect(page.getByRole("button", { name: "Enviando…" })).toBeDisabled();
  await page.clock.fastForward(1_000);

  const message = page.getByRole("status").locator("p");
  await expect(message).toContainText("no sabemos si tu mensaje llegó");
  await expect(message).not.toContainText("Inténtalo de nuevo");
  await expect(message).toBeFocused();
  await expect(message).toBeInViewport({ ratio: 1 });
  await expect(message.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/\d+\?text=/,
  );
  await expect(page.getByRole("button", { name: "Enviar" })).toBeEnabled();
  await expect(page.getByLabel("Nombre")).toHaveValue("Prueba automática");
});

test("what the visitor types before the form starts to work is kept", async ({
  page,
}) => {
  // A slow phone or network: the scripts of the page arrive after the visitor starts typing.
  /** @type {() => void} */
  let arrive = () => {};
  const held = new Promise((resolve) => (arrive = () => resolve(undefined)));
  await page.route("**/_astro/*.js", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/contacto", { waitUntil: "commit" });
  const send = page.getByRole("button", { name: "Enviar" });
  await expect(send).toBeDisabled();
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel("Correo electrónico").fill("prueba@example.com");
  await page.getByLabel(/qué tienes en mente/i).fill("Una mesa de 2 m.");
  await page.getByLabel(/cómo prefieres/i).selectOption("phone");
  await page.getByLabel(/qué servicio/i).selectOption({ index: 2 });
  const service = await page.getByLabel(/qué servicio/i).inputValue();
  expect(service).not.toBe("");

  arrive();
  await expect(send).toBeEnabled();
  await expect(page.getByLabel("Nombre")).toHaveValue("Prueba automática");
  await expect(page.getByLabel("Correo electrónico")).toHaveValue(
    "prueba@example.com",
  );
  await expect(page.getByLabel(/qué tienes en mente/i)).toHaveValue(
    "Una mesa de 2 m.",
  );
  await expect(page.getByLabel(/cómo prefieres/i)).toHaveValue("phone");
  await expect(page.getByLabel(/qué servicio/i)).toHaveValue(service);
  // The form knows them too: the phone is now required, as a call was picked.
  await send.click();
  await expect(page.locator("#phone-error")).toBeVisible();
});

test("the form shows the short privacy notice, with its link, right above the send button", async ({
  page,
}) => {
  await open(page);
  const note = page.locator("#contact-form .cf__note");
  await expect(note).toContainText(es.contact.form.privacyShort);
  await expect(note).toContainText(
    "Al enviar, aceptas nuestro aviso de privacidad",
  );
  const link = note.getByRole("link", { name: /aviso de privacidad/ });
  await expect(link).toHaveAttribute("href", "/aviso-de-privacidad");
  // The line sits above the button, so the notice is at hand when the form is sent.
  const lineBox = await note.boundingBox();
  const buttonBox = await page
    .getByRole("button", { name: "Enviar" })
    .boundingBox();
  expect(lineBox && buttonBox && lineBox.y < buttonBox.y).toBe(true);

  const [notice] = await Promise.all([
    page.context().waitForEvent("page"),
    link.click(),
  ]);
  await expect(notice).toHaveURL(/\/aviso-de-privacidad$/);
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

test("the message is required and its counter follows what is typed", async ({
  page,
}) => {
  await open(page);
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel("Correo electrónico").fill("prueba@example.com");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.locator("#message-error")).toHaveText(
    es.contact.form.errors.messageRequired,
  );
  const message = page.getByLabel(/qué tienes en mente/i);
  await expect(message).toBeFocused();
  const count = page.locator("#message-count");
  await expect(count).toHaveText("0 de 1000 caracteres");
  await message.fill("Una mesa de 2 m.");
  await expect(count).toHaveText("16 de 1000 caracteres");
  await expect(page.locator("#message-error")).toHaveCount(0);
});

test("the email is marked as optional when the visitor asks for WhatsApp or a call", async ({
  page,
}) => {
  await open(page);
  await expect(page.locator('label[for="email"]')).toHaveText(
    es.contact.form.email,
  );
  for (const method of ["whatsapp", "phone"]) {
    await page.getByLabel(/cómo prefieres/i).selectOption(method);
    await expect(page.locator('label[for="email"]')).toHaveText(
      es.contact.form.emailOptional,
    );
    await expect(page.locator('label[for="phone"]')).toHaveText(
      es.contact.form.phoneRequired,
    );
  }
});

test("every label sits above its field and the send button starts at their left edge", async ({
  page,
}) => {
  await open(page);
  const form = page.locator("#contact-form");
  const left = (await form.boundingBox())?.x ?? -1;
  for (const id of [
    "name",
    "contact-method",
    "email",
    "phone",
    "service",
    "message",
  ]) {
    const label = await page.locator(`label[for="${id}"]`).boundingBox();
    const field = await page.locator(`#${id}`).boundingBox();
    expect(label && field && label.y + label.height <= field.y, id).toBe(true);
    expect(Math.round(label?.x ?? 0), id).toBe(Math.round(left));
  }
  const button = await page
    .getByRole("button", { name: "Enviar" })
    .boundingBox();
  expect(Math.round(button?.x ?? 0)).toBe(Math.round(left));
});

test("on the contact page the callout does not link to the page itself", async ({
  page,
}) => {
  await open(page);
  await page.getByLabel("Nombre").fill("Prueba automática");
  const callout = page.locator(".callout");
  await expect(callout.getByRole("link")).toHaveCount(1);
  await expect(callout.getByRole("link")).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\//,
  );
  await expect(callout.locator('a[href="/contacto"]')).toHaveCount(0);
  // On any other page it still leads to the form.
  await page.goto("/");
  await expect(page.locator('.callout a[href="/contacto"]')).toHaveText(
    es.callout.primaryCta,
  );
});

test("the phone has a list of countries, in alphabetical order, with Mexico picked", async ({
  page,
}) => {
  await open(page);
  const list = page.getByLabel(es.contact.form.phoneCountry);
  await expect(list).toHaveValue("MX");
  await expect(list.locator("option:checked")).toHaveText("México (+52)");
  const names = await list.locator("option").allTextContents();
  expect(names.length).toBeGreaterThan(150);
  expect(names).toContain("Estados Unidos (+1)");
  expect(names).toContain("España (+34)");
  const collator = new Intl.Collator("es-MX");
  expect(names).toEqual([...names].sort(collator.compare));

  // The list and the number share a row when there is room, and stack on a narrow phone.
  const listBox = await list.boundingBox();
  const numberBox = await page.locator("#phone").boundingBox();
  const width = page.viewportSize()?.width ?? 0;
  if (listBox && numberBox && width >= 480) {
    expect(Math.round(listBox.y)).toBe(Math.round(numberBox.y));
    expect(listBox.x + listBox.width).toBeLessThanOrEqual(numberBox.x);
  } else if (listBox && numberBox) {
    expect(listBox.y + listBox.height).toBeLessThanOrEqual(numberBox.y);
  }
  expect(listBox?.height).toBeGreaterThanOrEqual(44);
});

test("a number of another country is sent with the code of the picked country", async ({
  page,
}) => {
  await open(page);
  await page.getByLabel(/cómo prefieres/i).selectOption("whatsapp");
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel(/qué tienes en mente/i).fill("Mensaje de prueba.");
  // Not a Mexican number: with Mexico picked it is refused.
  await page.getByLabel(/^Teléfono$/).fill("(212) 555-01");
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.locator("#phone-error")).toBeVisible();

  await page.getByLabel(es.contact.form.phoneCountry).selectOption("US");
  await expect(page.locator("#phone-error")).toHaveCount(0);
  await page.getByLabel(/^Teléfono$/).fill("(212) 555-0100");
  await passCaptcha(page);
  const request = page.waitForRequest(WEB3FORMS);
  await page.getByRole("button", { name: "Enviar" }).click();
  expect((await request).postDataJSON()).toMatchObject({
    phone: "+12125550100",
    contact_method: "WhatsApp",
  });
});

test("the captcha is loaded at the first touch of the form, not before", async ({
  page,
}) => {
  const captcha = await mockCaptcha(page);
  /** @type {string[]} */
  const asked = [];
  page.on("request", (request) => {
    if (request.url().includes("hcaptcha")) asked.push(request.url());
  });
  await open(page);
  await page.waitForLoadState("networkidle");
  expect(asked).toEqual([]);
  await expect(page.locator("#contact-form .cf__captcha")).toBeHidden();

  await page.getByLabel("Nombre").focus();
  const checkbox = captchaCheckbox(page);
  await expect(checkbox).toBeVisible();
  expect(captcha.scripts()).toBe(1);
  // In Spanish, the language of the page, whatever the browser is set to.
  expect(new URL(asked[0]).searchParams.get("hl")).toBe("es");

  // Above the notice and the send button, and reachable with the keyboard.
  const frame = await page.locator("#contact-form .cf__captcha").boundingBox();
  const note = await page.locator("#contact-form .cf__note").boundingBox();
  expect(frame && note && frame.y + frame.height <= note.y).toBe(true);
  await page.getByLabel(/qué tienes en mente/i).focus();
  await page.keyboard.press("Tab");
  await expect(checkbox).toBeFocused();
  await page.keyboard.press("Space");
  await expect(checkbox).toBeChecked();
  expect(captcha.scripts()).toBe(1);
});

test("the form is not sent without the answer of the captcha", async ({
  page,
}) => {
  let sends = 0;
  page.on("request", (request) => {
    if (request.url() === WEB3FORMS) sends += 1;
  });
  await open(page);
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel("Correo electrónico").fill("prueba@example.com");
  await page.getByLabel(/qué tienes en mente/i).fill("Una mesa de 2 m.");
  await page.getByRole("button", { name: "Enviar" }).click();

  const error = page.getByRole("alert");
  await expect(error).toHaveText(es.contact.form.captchaRequired);
  await expect(error).toBeInViewport();
  await expect(page.locator("#contact-form .cf__captcha")).toBeInViewport();
  expect(sends).toBe(0);
  await expect(page.getByLabel("Nombre")).toHaveValue("Prueba automática");

  await passCaptcha(page);
  await expect(error).toBeEmpty();
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(
    page.getByRole("dialog", { name: "¡Mensaje enviado!" }),
  ).toBeVisible();
  expect(sends).toBe(1);
});

test("one answer of the captcha is good for one send", async ({ page }) => {
  await page.unroute(WEB3FORMS);
  /** @type {unknown[]} */
  const tokens = [];
  await page.route(WEB3FORMS, (route) => {
    tokens.push(route.request().postDataJSON()["h-captcha-response"]);
    return route.fulfill({ status: 500, json: { success: false } });
  });
  await open(page);
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel("Correo electrónico").fill("prueba@example.com");
  await page.getByLabel(/qué tienes en mente/i).fill("Una mesa de 2 m.");
  await passCaptcha(page);
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByRole("status").locator("p")).toContainText(
    "No pudimos enviar tu mensaje.",
  );

  // The box is empty again, and a send without ticking it goes nowhere.
  await expect(captchaCheckbox(page)).not.toBeChecked();
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(page.getByRole("alert")).toHaveText(
    es.contact.form.captchaRequired,
  );
  await passCaptcha(page);
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect.poll(() => tokens).toEqual(["mock-token-1", "mock-token-2"]);
});

test("a captcha that cannot load offers WhatsApp with what the visitor wrote", async ({
  page,
}) => {
  let sends = 0;
  page.on("request", (request) => {
    if (request.url() === WEB3FORMS) sends += 1;
  });
  await mockCaptcha(page, { blocked: true });
  await open(page);
  await page.getByLabel("Nombre").fill("Prueba automática");
  await page.getByLabel("Correo electrónico").fill("prueba@example.com");
  await page.getByLabel(/qué tienes en mente/i).fill("Una mesa de 2 m.");
  await page.getByRole("button", { name: "Enviar" }).click();

  const message = page.getByRole("status").locator("p");
  await expect(message).toContainText(es.contact.form.captchaFailure);
  await expect(message).toBeFocused();
  await expect(message).toBeInViewport({ ratio: 1 });
  const href = await message
    .getByRole("link", { name: /WhatsApp/ })
    .getAttribute("href");
  const url = new URL(href ?? "");
  expect(url.origin + url.pathname).toBe(`https://wa.me/${site.whatsapp}`);
  expect(url.searchParams.get("text")).toContain("Mensaje: Una mesa de 2 m.");
  expect(sends).toBe(0);
  await expect(page.getByLabel("Nombre")).toHaveValue("Prueba automática");

  // The blocker is off: the next try loads the captcha and the form works.
  await mockCaptcha(page);
  await page.getByRole("button", { name: "Enviar" }).click();
  await passCaptcha(page);
  await page.getByRole("button", { name: "Enviar" }).click();
  await expect(
    page.getByRole("dialog", { name: "¡Mensaje enviado!" }),
  ).toBeVisible();
});

test("the captcha fits in the form of a 320 px phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await open(page);
  await page.getByLabel("Nombre").focus();
  await expect(captchaCheckbox(page)).toBeVisible();
  const frame = page.locator("#contact-form .cf__captcha iframe");
  const form = await page.locator("#contact-form").boundingBox();
  const box = await frame.boundingBox();
  expect(box && form && box.x + box.width <= form.x + form.width + 0.5).toBe(
    true,
  );
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth,
    ),
  ).toBe(true);
});
