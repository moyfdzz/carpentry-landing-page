import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { es } from "../copy/es.js";
import {
  CAPTCHA_FIELD,
  CAPTCHA_SITE_KEY,
  loadCaptcha,
} from "../utils/captcha.js";
import ContactForm from "./ContactForm.jsx";

// No test loads hCaptcha: the loader is replaced, and each test says how the captcha behaves.
vi.mock("../utils/captcha.js", async (importOriginal) => ({
  ...(await importOriginal()),
  loadCaptcha: vi.fn(),
}));

/** @typedef {import("../utils/captcha.js").CaptchaOptions} CaptchaOptions */

/**
 * A stand-in for hCaptcha. It draws a frame, as the real one does, and keeps what the form
 * asked for, so a test can answer as the visitor or as hCaptcha would.
 * @param {object} [behaviour] How it behaves.
 * @param {boolean} [behaviour.passes] True (the default) for a visitor who has already passed:
 *   the answer is there as soon as the widget is drawn, and again after each send.
 * @returns {{ render: import("vitest").Mock, reset: import("vitest").Mock,
 *   options: () => CaptchaOptions }} The stand-in.
 */
function fakeCaptcha({ passes = true } = {}) {
  /** @type {CaptchaOptions | undefined} */
  let asked;
  let answers = 0;
  const answer = () => asked?.callback(`test-token-${++answers}`);
  const api = {
    render: vi.fn(
      /**
       * @param {HTMLElement} box Where to draw.
       * @param {CaptchaOptions} options What the form asked for.
       * @returns {string} The id of the widget.
       */
      (box, options) => {
        asked = options;
        box.append(document.createElement("iframe"));
        if (passes) answer();
        return "widget-1";
      },
    ),
    reset: vi.fn(() => {
      if (passes) answer();
    }),
    options: () => {
      if (!asked) throw new Error("The captcha was never drawn.");
      return asked;
    },
  };
  vi.mocked(loadCaptcha).mockResolvedValue(api);
  return api;
}

const copy = es.contact.form;
const services = [
  { slug: "muebles-a-medida", name: "Muebles a medida" },
  { slug: "reparacion-de-muebles", name: "Reparación de muebles" },
];
const countries = [
  { iso: "ES", name: "España", code: "34" },
  { iso: "US", name: "Estados Unidos", code: "1" },
  { iso: "MX", name: "México", code: "52" },
];
const whatsappUrl = "https://wa.me/520000000000";

/**
 * Renders the form with test props.
 * @param {Partial<import("./ContactForm.jsx").ContactFormProps>} [props] Props to change.
 * @returns {ReturnType<typeof render>} The render result.
 */
function renderForm(props = {}) {
  return render(formElement(props));
}

/**
 * The form with test props, not rendered yet.
 * @param {Partial<import("./ContactForm.jsx").ContactFormProps>} [props] Props to change.
 * @returns {import("react").JSX.Element} The element.
 */
function formElement(props = {}) {
  return (
    <ContactForm
      copy={copy}
      web3formsKey="test-key"
      siteName="Taller de prueba"
      services={services}
      countries={countries}
      defaultCountry="MX"
      whatsappUrl={whatsappUrl}
      {...props}
    />
  );
}

/**
 * Types a value into a field found by its label.
 * @param {string | RegExp} label The label.
 * @param {string} value The value.
 */
function type(label, value) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

const submit = () =>
  fireEvent.click(screen.getByRole("button", { name: copy.submit }));

beforeEach(() => {
  window.history.replaceState(null, "", "/contacto");
  vi.mocked(loadCaptcha).mockReset();
  fakeCaptcha();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ContactForm", () => {
  it("labels every field and hides the spam trap", () => {
    const { container } = renderForm();
    for (const label of [
      copy.name,
      copy.email,
      copy.phone,
      copy.service,
      copy.message,
      copy.method,
    ]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    const trap = container.querySelector('[name="botcheck"]');
    expect(trap?.closest("[aria-hidden='true']")).not.toBeNull();
    expect(trap).toHaveAttribute("tabindex", "-1");
  });

  it("shows inline errors, tied to their fields, and focuses the first one", () => {
    renderForm();
    submit();
    const name = screen.getByLabelText(copy.name);
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription(copy.errors.nameRequired);
    expect(screen.getByLabelText(copy.email)).toHaveAccessibleDescription(
      copy.errors.emailRequired,
    );
    expect(name).toHaveFocus();
  });

  it("clears the error of a field when the visitor types in it", () => {
    renderForm();
    submit();
    type(copy.name, "Ana");
    expect(screen.getByLabelText(copy.name)).toHaveAttribute(
      "aria-invalid",
      "false",
    );
    expect(screen.queryByText(copy.errors.nameRequired)).toBeNull();
  });

  it("asks for the phone, and not the email, when the visitor wants WhatsApp", () => {
    renderForm();
    type(copy.method, "whatsapp");
    type(copy.name, "Ana");
    submit();
    expect(
      screen.getByLabelText(new RegExp(`^${copy.phoneRequired}$`)),
    ).toHaveAccessibleDescription(
      `${copy.errors.phoneRequired} ${copy.phoneHint}`,
    );
    // The email is marked as optional then, and an empty one is no error.
    expect(screen.getByLabelText(copy.emailOptional)).toHaveAttribute(
      "aria-invalid",
      "false",
    );
  });

  it("offers the countries next to the phone, with Mexico picked", () => {
    renderForm();
    const list = screen.getByRole("combobox", { name: copy.phoneCountry });
    expect(list).toHaveValue("MX");
    expect(
      Array.from(list.querySelectorAll("option"), (item) => item.textContent),
    ).toEqual(["España (+34)", "Estados Unidos (+1)", "México (+52)"]);
    // The label of the field is still the number's.
    expect(screen.getByLabelText(copy.phone)).toHaveAttribute("type", "tel");
  });

  it("checks the phone against the picked country and sends it with that code", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);
    renderForm();
    type(copy.method, "whatsapp");
    type(copy.name, "Ana");
    type(copy.message, "Un clóset.");
    // Nine digits are not a Mexican number...
    type(new RegExp(`^${copy.phoneRequired}$`), "612 34 56 78");
    submit();
    const phone = screen.getByLabelText(new RegExp(`^${copy.phoneRequired}$`));
    expect(phone).toHaveAccessibleDescription(
      `${copy.errors.phoneInvalid} ${copy.phoneHint}`,
    );
    expect(fetchMock).not.toHaveBeenCalled();
    // ...but they are a Spanish one, and picking the country clears the error.
    type(copy.phoneCountry, "ES");
    expect(phone).toHaveAttribute("aria-invalid", "false");
    submit();
    await screen.findByText(copy.successTitle);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).phone).toBe(
      "+34612345678",
    );
  });

  it("requires the message, with its own error", () => {
    renderForm();
    type(copy.name, "Ana");
    type(copy.email, "ana@example.com");
    submit();
    const message = screen.getByLabelText(copy.message);
    expect(message).toBeRequired();
    expect(message).toHaveAttribute("aria-invalid", "true");
    expect(message).toHaveAccessibleDescription(copy.errors.messageRequired);
    expect(message).toHaveFocus();
  });

  it("counts the characters of the message and speaks only near the limit", () => {
    const { container } = renderForm();
    const count = /** @type {HTMLElement} */ (
      container.querySelector("#message-count")
    );
    const spoken = /** @type {HTMLElement} */ (
      container.querySelector(".cf__field [aria-live='polite']")
    );
    expect(count).toHaveTextContent("0 de 1000 caracteres");
    // Not the description of the field, which a screen reader could read again on every key.
    expect(screen.getByLabelText(copy.message)).not.toHaveAttribute(
      "aria-describedby",
    );
    type(copy.message, "a".repeat(500));
    expect(count).toHaveTextContent("500 de 1000 caracteres");
    expect(spoken).toBeEmptyDOMElement();
    type(copy.message, "a".repeat(950));
    expect(spoken).toHaveTextContent("Te quedan 50 caracteres.");
    type(copy.message, "a".repeat(951));
    expect(spoken).toBeEmptyDOMElement();
    // A paste that jumps over the steps of 20 and 10 still says what is left.
    type(copy.message, "a".repeat(995));
    expect(spoken).toHaveTextContent("Te quedan 5 caracteres.");
    expect(count).not.toHaveClass("cf__count--over");
    type(copy.message, "a".repeat(1001));
    expect(count).toHaveTextContent("1001 de 1000 caracteres");
    expect(count).toHaveClass("cf__count--over");
    expect(spoken).toHaveTextContent("Tu mensaje pasa de 1000 caracteres.");
  });

  it("sends a number of another country with its own country code", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);
    renderForm();
    type(copy.method, "whatsapp");
    type(copy.name, "Ana");
    type(new RegExp(`^${copy.phoneRequired}$`), "+1 (212) 555-0100");
    type(copy.message, "Un clóset.");
    submit();
    await screen.findByText(copy.successTitle);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).phone).toBe(
      "+12125550100",
    );
  });

  it("picks the service named in the address", () => {
    window.history.replaceState(
      null,
      "",
      "/contacto?servicio=reparacion-de-muebles",
    );
    renderForm();
    expect(screen.getByLabelText(copy.service)).toHaveValue(
      "reparacion-de-muebles",
    );
  });

  it("ignores a service that does not exist", () => {
    window.history.replaceState(null, "", "/contacto?servicio=otro");
    renderForm();
    expect(screen.getByLabelText(copy.service)).toHaveValue("");
  });

  it("sends JSON to Web3Forms and confirms in a dialog", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);
    window.history.replaceState(
      null,
      "",
      "/contacto?servicio=muebles-a-medida",
    );
    renderForm();
    type(copy.name, " Ana López ");
    type(copy.email, "ana@example.com");
    type(copy.phone, "81 1234 5678");
    type(copy.message, "Un clóset.");
    submit();

    expect(await screen.findByText(copy.successTitle)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.web3forms.com/submit");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({
      access_key: "test-key",
      subject: `${copy.subject}: Ana López`,
      from_name: "Taller de prueba",
      name: "Ana López",
      email: "ana@example.com",
      phone: "+52 8112345678",
      contact_method: copy.methods.email,
      service: "Muebles a medida",
      message: "Un clóset.",
      botcheck: false,
      [CAPTCHA_FIELD]: "test-token-1",
    });
    expect(screen.getByLabelText(copy.name)).toHaveValue("");
  });

  it("links the privacy notice before the send button, in a new tab that it announces", () => {
    renderForm();
    const link = screen.getByRole("link", {
      name: `${copy.privacyLink} ${copy.privacyLinkNewTab}`,
    });
    expect(link).toHaveAttribute("href", "/aviso-de-privacidad");
    expect(link).toHaveAttribute("target", "_blank");
    // The words about the new tab are in the name of the link, for screen readers, but not shown.
    expect(screen.getByText(copy.privacyLinkNewTab)).toHaveClass("cf__sr-only");
    expect(link.closest("p")).toHaveTextContent(
      `${copy.privacyShort} ${copy.privacyNote}`,
    );
    const button = screen.getByRole("button", { name: copy.submit });
    // Before the button in reading order, so the notice is at hand when the form is sent.
    expect(
      link.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("does not send an invalid form", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderForm();
    submit();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [
      "the service refuses it",
      () =>
        Promise.resolve({ ok: false, json: async () => ({ success: false }) }),
    ],
    ["the network fails", () => Promise.reject(new Error("offline"))],
  ])("offers WhatsApp when %s", async (_case, response) => {
    vi.stubGlobal("fetch", vi.fn(response));
    renderForm();
    type(copy.name, "Ana");
    type(copy.email, "ana@example.com");
    type(copy.message, "Un clóset.");
    submit();
    const link = await screen.findByRole("link", { name: copy.whatsappCta });
    expect(link.getAttribute("href")).toContain(`${whatsappUrl}?text=`);
    expect(screen.getByRole("status")).toHaveTextContent(copy.failure);
    expect(screen.getByRole("button", { name: copy.submit })).toBeEnabled();
  });

  it("offers WhatsApp instead of sending when there is no key", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderForm({ web3formsKey: "" });
    type(copy.name, "Ana");
    type(copy.email, "ana@example.com");
    type(copy.message, "Un clóset.");
    submit();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(copy.unavailable),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("clears an old failure message when the visitor edits the form", async () => {
    renderForm({ web3formsKey: "" });
    type(copy.name, "Ana");
    type(copy.email, "ana@example.com");
    type(copy.message, "Un clóset.");
    submit();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(copy.unavailable),
    );
    type(copy.message, "Otra idea.");
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("leaves out an empty email instead of sending it blank", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);
    renderForm();
    type(copy.method, "phone");
    type(copy.name, "Ana");
    type(new RegExp(`^${copy.phoneRequired}$`), "8112345678");
    type(copy.message, "Un clóset.");
    submit();
    await screen.findByText(copy.successTitle);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).not.toHaveProperty("email");
    expect(body.phone).toBe("+52 8112345678");
    expect(body.contact_method).toBe(copy.methods.phone);
  });

  it("keeps what the visitor typed before the form started to work", async () => {
    window.history.replaceState(
      null,
      "",
      "/contacto?servicio=muebles-a-medida",
    );
    // The page as the build writes it: the fields are there before React runs.
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(formElement());
    /**
     * Fills in a field of the page the way a visitor does before React runs.
     * @param {string} id Id of the field.
     * @param {string} value What the visitor typed or picked.
     */
    const early = (id, value) => {
      const field = /** @type {HTMLInputElement} */ (
        container.querySelector(`#${id}`)
      );
      field.value = value;
    };
    early("name", "Ana López");
    early("email", "ana@example.com");
    early("phone", "8112345678");
    early("phone-country", "US");
    early("message", "Un clóset de pino.");
    early("contact-method", "whatsapp");
    early("service", "reparacion-de-muebles");
    // A browser can bring a field back locked after a reload in the middle of a send.
    /** @type {HTMLInputElement} */ (
      container.querySelector("#name")
    ).disabled = true;

    render(formElement(), { container, hydrate: true });
    const button = await screen.findByRole("button", { name: copy.submit });
    await waitFor(() => expect(button).toBeEnabled());

    expect(container.querySelector("#name")).toHaveValue("Ana López");
    expect(container.querySelector("#name")).toBeEnabled();
    expect(container.querySelector("#email")).toHaveValue("ana@example.com");
    expect(container.querySelector("#phone")).toHaveValue("8112345678");
    expect(container.querySelector("#phone-country")).toHaveValue("US");
    expect(container.querySelector("#message")).toHaveValue(
      "Un clóset de pino.",
    );
    expect(container.querySelector("#contact-method")).toHaveValue("whatsapp");
    // The visitor's own pick wins over the service of the address.
    expect(container.querySelector("#service")).toHaveValue(
      "reparacion-de-muebles",
    );

    // And it is what the form sends, not only what the fields show.
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
    vi.stubGlobal("fetch", fetchMock);
    fireEvent.click(button);
    await screen.findByText(copy.successTitle);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
      name: "Ana López",
      email: "ana@example.com",
      phone: "+18112345678",
      contact_method: copy.methods.whatsapp,
      service: "Reparación de muebles",
      message: "Un clóset de pino.",
    });
  });

  it("locks the fields and the button while it sends", async () => {
    /** @type {(value: unknown) => void} */
    let answer = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise((resolve) => (answer = resolve))),
    );
    renderForm();
    type(copy.name, "Ana");
    type(copy.email, "ana@example.com");
    type(copy.message, "Un clóset.");
    submit();

    const fields = [
      copy.name,
      copy.method,
      copy.email,
      copy.phone,
      copy.phoneCountry,
      copy.service,
      copy.message,
    ].map((label) => screen.getByLabelText(label));
    // The form waits for the captcha before it locks, so not in the same instant.
    await waitFor(() => {
      for (const field of fields) expect(field).toBeDisabled();
    });
    expect(screen.getByRole("button", { name: copy.sending })).toBeDisabled();

    answer({ ok: false, json: async () => ({ success: false }) });
    await screen.findByRole("link", { name: copy.whatsappCta });
    for (const field of fields) expect(field).toBeEnabled();
  });

  describe("when the service never answers", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it("gives up after 15 seconds and says the message may have arrived", async () => {
      // Like the real fetch: it only ends when its signal is aborted.
      const fetchMock = vi.fn(
        (_url, init) =>
          new Promise((_resolve, reject) => {
            init.signal.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError")),
            );
          }),
      );
      vi.stubGlobal("fetch", fetchMock);
      renderForm();
      type(copy.name, "Ana");
      type(copy.email, "ana@example.com");
      type(copy.message, "Un clóset.");
      submit();

      await act(() => vi.advanceTimersByTimeAsync(14_000));
      expect(screen.getByRole("button", { name: copy.sending })).toBeDisabled();

      await act(() => vi.advanceTimersByTimeAsync(1_000));
      expect(screen.getByRole("status")).toHaveTextContent(copy.timeout);
      expect(screen.getByRole("status")).not.toHaveTextContent(copy.failure);
      expect(
        screen.getByRole("link", { name: copy.whatsappCta }),
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: copy.submit })).toBeEnabled();
      expect(screen.getByLabelText(copy.name)).toHaveValue("Ana");
    });

    it("says the same when the answer starts and never ends", async () => {
      const fetchMock = vi.fn((_url, init) =>
        Promise.resolve({
          ok: true,
          json: () =>
            new Promise((_resolve, reject) => {
              init.signal.addEventListener("abort", () =>
                reject(new DOMException("Aborted", "AbortError")),
              );
            }),
        }),
      );
      vi.stubGlobal("fetch", fetchMock);
      renderForm();
      type(copy.name, "Ana");
      type(copy.email, "ana@example.com");
      type(copy.message, "Un clóset.");
      submit();
      await act(() => vi.advanceTimersByTimeAsync(15_000));
      expect(screen.getByRole("status")).toHaveTextContent(copy.timeout);
      expect(screen.getByRole("status")).not.toHaveTextContent(copy.failure);
    });
  });

  it("brings the message back when the same form fails again", async () => {
    renderForm({ web3formsKey: "" });
    type(copy.name, "Ana");
    type(copy.email, "ana@example.com");
    type(copy.message, "Un clóset.");
    submit();
    const link = await screen.findByRole("link", { name: copy.whatsappCta });
    const message = /** @type {HTMLElement} */ (link.closest("p"));
    await waitFor(() => expect(message).toHaveFocus());
    // The visitor goes back to a field and sends again without changing anything.
    screen.getByLabelText(copy.name).focus();
    submit();
    await waitFor(() => expect(message).toHaveFocus());
  });

  it.each([
    ["the send fails", "test-key", copy.failure],
    ["there is no key", "", copy.unavailable],
  ])(
    "moves the focus and the screen to the message when %s",
    async (_case, web3formsKey, text) => {
      vi.stubGlobal(
        "fetch",
        vi.fn(() => Promise.reject(new Error("offline"))),
      );
      const scrollIntoView = vi.fn();
      Element.prototype.scrollIntoView = scrollIntoView;
      try {
        renderForm({ web3formsKey });
        type(copy.name, "Ana");
        type(copy.email, "ana@example.com");
        type(copy.message, "Un clóset.");
        submit();
        const link = await screen.findByRole("link", {
          name: copy.whatsappCta,
        });
        const message = /** @type {HTMLElement} */ (link.closest("p"));
        expect(message).toHaveTextContent(text);
        await waitFor(() => expect(message).toHaveFocus());
        expect(scrollIntoView.mock.contexts).toContain(message);
        // Inside the live region, so a screen reader announces it.
        expect(screen.getByRole("status")).toContainElement(message);
      } finally {
        // jsdom has no scrollIntoView of its own.
        Reflect.deleteProperty(Element.prototype, "scrollIntoView");
      }
    },
  );

  it("opens WhatsApp with what the visitor already wrote when the send fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );
    renderForm();
    type(copy.method, "phone");
    type(copy.name, " Ana López ");
    type(copy.emailOptional, "ana@example.com");
    type(new RegExp(`^${copy.phoneRequired}$`), "81 1234 5678");
    type(copy.service, "muebles-a-medida");
    type(copy.message, "Un clóset & dos puertas.");
    submit();
    const link = await screen.findByRole("link", { name: copy.whatsappCta });
    const url = new URL(link.getAttribute("href") ?? "");
    expect(`${url.origin}${url.pathname}`).toBe(whatsappUrl);
    const draft = copy.whatsappDraft;
    expect(url.searchParams.get("text")).toBe(
      [
        draft.intro,
        `${draft.name} Ana López`,
        `${draft.email} ana@example.com`,
        `${draft.phone} +52 8112345678`,
        `${draft.method} ${copy.methods.phone}`,
        `${draft.service} Muebles a medida`,
        `${draft.message} Un clóset & dos puertas.`,
      ].join("\n"),
    );
  });

  it("leaves the empty fields out of the WhatsApp text", async () => {
    renderForm({ web3formsKey: "" });
    type(copy.name, "Ana");
    type(copy.email, "ana@example.com");
    type(copy.message, "Un clóset.");
    submit();
    const link = await screen.findByRole("link", { name: copy.whatsappCta });
    const draft = copy.whatsappDraft;
    expect(
      new URL(link.getAttribute("href") ?? "").searchParams.get("text"),
    ).toBe(
      [
        draft.intro,
        `${draft.name} Ana`,
        `${draft.email} ana@example.com`,
        `${draft.method} ${copy.methods.email}`,
        `${draft.message} Un clóset.`,
      ].join("\n"),
    );
  });

  it("writes no text of its own: everything visible comes from the copy", async () => {
    // Every text of the copy becomes a marker, so any other word on screen was written in the
    // markup of the island.
    const marked = /** @type {typeof copy} */ (
      JSON.parse(JSON.stringify(copy), (_key, value) =>
        typeof value === "string" ? "§" : value,
      )
    );
    const { container } = renderForm({ copy: marked, web3formsKey: "" });
    const ownText = () => {
      let text = container.textContent ?? "";
      for (const service of services) text = text.replaceAll(service.name, "");
      return text.replace(/[§\s]/g, "");
    };
    const button = /** @type {HTMLElement} */ (
      container.querySelector("button")
    );
    // With the errors shown.
    fireEvent.click(button);
    expect(container.querySelector("#name-error")).not.toBeNull();
    expect(ownText()).toBe("");
    // With the message that offers WhatsApp.
    for (const [id, value] of [
      ["name", "Ana"],
      ["email", "ana@example.com"],
      // What is typed in a textarea is part of its text: the marker keeps it out of the count.
      ["message", "§"],
    ]) {
      const field = /** @type {HTMLElement} */ (
        container.querySelector(`#${id}`)
      );
      fireEvent.change(field, { target: { value } });
    }
    fireEvent.click(button);
    await waitFor(() =>
      expect(screen.getByRole("status")).not.toBeEmptyDOMElement(),
    );
    expect(ownText()).toBe("");
  });
});

describe("ContactForm captcha", () => {
  /**
   * Fills in a form that passes the validation.
   */
  const fill = () => {
    type(copy.name, "Ana");
    type(copy.email, "ana@example.com");
    type(copy.message, "Un clóset.");
  };

  /**
   * Replaces `fetch` with one that answers as Web3Forms does.
   * @param {boolean} [success] False for an answer that says the send failed.
   * @returns {import("vitest").Mock} The replacement.
   */
  const stubFetch = (success = true) => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: success,
      json: async () => ({ success }),
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  };

  it("is not loaded until the visitor touches the form", async () => {
    const captcha = fakeCaptcha();
    const { container } = renderForm();
    expect(loadCaptcha).not.toHaveBeenCalled();
    expect(container.querySelector(".cf__captcha")).toBeEmptyDOMElement();

    fireEvent.focus(screen.getByLabelText(copy.name));
    await waitFor(() => expect(captcha.render).toHaveBeenCalledTimes(1));
    const [box, options] = captcha.render.mock.calls[0];
    expect(box).toBe(container.querySelector(".cf__captcha"));
    expect(options.sitekey).toBe(CAPTCHA_SITE_KEY);

    // However much the visitor does next, it is loaded and drawn once.
    fireEvent.pointerDown(screen.getByLabelText(copy.message));
    fill();
    await act(async () => {});
    expect(loadCaptcha).toHaveBeenCalledTimes(1);
    expect(captcha.render).toHaveBeenCalledTimes(1);
  });

  it("is drawn before the privacy notice and the send button", async () => {
    const { container } = renderForm();
    fireEvent.focus(screen.getByLabelText(copy.name));
    const frame = await waitFor(() => {
      const found = container.querySelector(".cf__captcha iframe");
      expect(found).not.toBeNull();
      return /** @type {HTMLIFrameElement} */ (found);
    });
    const button = screen.getByRole("button", { name: copy.submit });
    expect(
      frame.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      screen.getByLabelText(copy.message).compareDocumentPosition(frame) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("does not send without the answer of the captcha, and says what is missing", async () => {
    const fetchMock = stubFetch();
    const captcha = fakeCaptcha({ passes: false });
    const { container } = renderForm();
    fill();
    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      copy.captchaRequired,
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(container.querySelector(".cf__captcha iframe")).toHaveFocus();
    // What the visitor wrote is still there.
    expect(screen.getByLabelText(copy.message)).toHaveValue("Un clóset.");

    // The visitor passes: the error goes away and the next send carries the answer.
    act(() => captcha.options().callback("token-of-the-visitor"));
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
    submit();
    expect(await screen.findByText(copy.successTitle)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)[CAPTCHA_FIELD]).toBe(
      "token-of-the-visitor",
    );
  });

  it("asks for a new answer after each send: one answer is good for one send", async () => {
    const fetchMock = stubFetch(false);
    const captcha = fakeCaptcha({ passes: false });
    renderForm();
    fill();
    await waitFor(() => expect(captcha.render).toHaveBeenCalled());
    act(() => captcha.options().callback("first"));
    submit();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(copy.failure),
    );
    expect(captcha.reset).toHaveBeenCalledWith("widget-1");

    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      copy.captchaRequired,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["expires", "expired-callback"],
    ["is left open too long", "chalexpired-callback"],
  ])(
    "does not send an answer that %s",
    async (_case, /** @type {string} */ event) => {
      const fetchMock = stubFetch();
      const captcha = fakeCaptcha();
      renderForm();
      fill();
      await waitFor(() => expect(captcha.render).toHaveBeenCalled());
      const options = /** @type {Record<string, () => void>} */ (
        /** @type {unknown} */ (captcha.options())
      );
      act(() => options[event]());
      submit();
      expect(await screen.findByRole("alert")).toHaveTextContent(
        copy.captchaRequired,
      );
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("offers WhatsApp, with what the visitor wrote, when the captcha cannot load", async () => {
    const fetchMock = stubFetch();
    vi.mocked(loadCaptcha).mockRejectedValue(new Error("blocked"));
    renderForm();
    fill();
    submit();

    const status = screen.getByRole("status");
    await waitFor(() => expect(status).toHaveTextContent(copy.captchaFailure));
    expect(fetchMock).not.toHaveBeenCalled();
    const link = screen.getByRole("link", { name: copy.whatsappCta });
    const text = new URL(link.getAttribute("href") ?? "").searchParams.get(
      "text",
    );
    expect(text).toContain("Un clóset.");
    expect(status.querySelector("p")).toHaveFocus();

    // The captcha loads at the next try (the connection is back): the form works again.
    const captcha = fakeCaptcha();
    submit();
    expect(await screen.findByText(copy.successTitle)).toBeInTheDocument();
    expect(captcha.render).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("offers WhatsApp when the captcha says it cannot work", async () => {
    const fetchMock = stubFetch();
    const captcha = fakeCaptcha({ passes: false });
    renderForm();
    fill();
    await waitFor(() => expect(captcha.render).toHaveBeenCalled());
    act(() => captcha.options()["error-callback"]("rate-limited"));
    submit();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(copy.captchaFailure),
    );
    expect(fetchMock).not.toHaveBeenCalled();

    // The widget starts again, so the next try is a fresh one: it asks for the box, and the
    // visitor who ticks it can send.
    expect(captcha.reset).toHaveBeenCalledWith("widget-1");
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      copy.captchaRequired,
    );
    act(() => captcha.options().callback("after-the-error"));
    submit();
    expect(await screen.findByText(copy.successTitle)).toBeInTheDocument();
  });

  it("does not ask again for a blocked script at every key, only when the visitor sends", async () => {
    stubFetch();
    vi.mocked(loadCaptcha).mockRejectedValue(new Error("blocked"));
    renderForm();
    fireEvent.focus(screen.getByLabelText(copy.name));
    await act(async () => {});
    fill();
    fireEvent.pointerDown(screen.getByLabelText(copy.message));
    type(copy.message, "Un clóset de tres puertas.");
    await act(async () => {});
    expect(loadCaptcha).toHaveBeenCalledTimes(1);

    submit();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(copy.captchaFailure),
    );
    expect(loadCaptcha).toHaveBeenCalledTimes(2);
  });

  it("says it is working, and takes no second press, while it waits for the captcha", async () => {
    const fetchMock = stubFetch();
    /** @type {(api: import("../utils/captcha.js").CaptchaApi) => void} */
    let arrive = () => {};
    vi.mocked(loadCaptcha).mockReturnValue(
      new Promise((resolve) => (arrive = resolve)),
    );
    renderForm();
    fill();
    submit();
    const button = await screen.findByRole("button", { name: copy.sending });
    expect(button).toBeDisabled();
    expect(screen.getByLabelText(copy.name)).toBeDisabled();
    fireEvent.submit(/** @type {HTMLFormElement} */ (button.closest("form")));

    // The captcha arrives, with its box not ticked: the form is free again and asks for it.
    const captcha = fakeCaptcha({ passes: false });
    await act(async () => arrive(captcha));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      copy.captchaRequired,
    );
    expect(screen.getByRole("button", { name: copy.submit })).toBeEnabled();
    expect(screen.getByLabelText(copy.name)).toBeEnabled();
    expect(captcha.render).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("is never loaded by a form that has no key and cannot send", async () => {
    renderForm({ web3formsKey: "" });
    fill();
    submit();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(copy.unavailable),
    );
    expect(loadCaptcha).not.toHaveBeenCalled();
  });

  it("asks for the compact widget when the form is narrower than the normal one", async () => {
    const captcha = fakeCaptcha();
    const { container } = renderForm();
    const form = /** @type {HTMLFormElement} */ (
      container.querySelector("form")
    );
    Object.defineProperty(form, "clientWidth", { value: 280 });
    fireEvent.focus(screen.getByLabelText(copy.name));
    await waitFor(() => expect(captcha.render).toHaveBeenCalled());
    expect(captcha.render.mock.calls[0][1].size).toBe("compact");
  });
});
