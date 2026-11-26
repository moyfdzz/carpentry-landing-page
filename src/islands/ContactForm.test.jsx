import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { es } from "../copy/es.js";
import ContactForm from "./ContactForm.jsx";

const copy = es.contact.form;
const services = [
  { slug: "muebles-a-medida", name: "Muebles a medida" },
  { slug: "reparacion-de-muebles", name: "Reparación de muebles" },
];
const whatsappUrl = "https://wa.me/520000000000";

/**
 * Renders the form with test props.
 * @param {Partial<import("./ContactForm.jsx").ContactFormProps>} [props] Props to change.
 * @returns {ReturnType<typeof render>} The render result.
 */
function renderForm(props = {}) {
  return render(
    <ContactForm
      copy={copy}
      web3formsKey="test-key"
      siteName="Taller de prueba"
      services={services}
      whatsappUrl={whatsappUrl}
      {...props}
    />,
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

/** Ticks the box that accepts the privacy notice. */
const accept = () => {
  fireEvent.click(screen.getByLabelText(copy.consent));
};

beforeEach(() => {
  window.history.replaceState(null, "", "/contacto");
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
    expect(screen.getByLabelText(copy.email)).toHaveAttribute(
      "aria-invalid",
      "false",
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
    accept();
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
      privacy_consent: copy.consent,
      botcheck: false,
    });
    expect(screen.getByLabelText(copy.name)).toHaveValue("");
    // The next message asks for consent again.
    expect(screen.getByLabelText(copy.consent)).not.toBeChecked();
  });

  it("shows the simplified privacy notice with a link to the full one", () => {
    renderForm();
    const link = screen.getByRole("link", {
      name: `${copy.privacyLink} ${copy.privacyLinkNewTab}`,
    });
    expect(link).toHaveAttribute("href", "/aviso-de-privacidad");
    expect(link.closest("p")).toHaveTextContent(copy.privacyNotice);
    expect(screen.getByLabelText(copy.consent)).not.toBeChecked();
  });

  it("never sends without consent, and points to the box", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderForm();
    type(copy.name, "Ana");
    type(copy.email, "ana@example.com");
    submit();
    expect(fetchMock).not.toHaveBeenCalled();
    const box = screen.getByLabelText(copy.consent);
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(box).toHaveAccessibleDescription(copy.errors.consentRequired);
    expect(box).toHaveFocus();
    accept();
    expect(box).toHaveAttribute("aria-invalid", "false");
    expect(screen.queryByText(copy.errors.consentRequired)).toBeNull();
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
    accept();
    submit();
    const link = await screen.findByRole("link", { name: copy.whatsappCta });
    expect(link).toHaveAttribute("href", whatsappUrl);
    expect(screen.getByRole("status")).toHaveTextContent(copy.failure);
    expect(screen.getByRole("button", { name: copy.submit })).toBeEnabled();
  });

  it("offers WhatsApp instead of sending when there is no key", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderForm({ web3formsKey: "" });
    type(copy.name, "Ana");
    type(copy.email, "ana@example.com");
    accept();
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
    accept();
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
    accept();
    submit();
    await screen.findByText(copy.successTitle);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body).not.toHaveProperty("email");
    expect(body.phone).toBe("+52 8112345678");
    expect(body.contact_method).toBe(copy.methods.phone);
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
    ]) {
      const field = /** @type {HTMLElement} */ (
        container.querySelector(`#${id}`)
      );
      fireEvent.change(field, { target: { value } });
    }
    fireEvent.click(
      /** @type {HTMLElement} */ (container.querySelector("#consent")),
    );
    fireEvent.click(button);
    await waitFor(() =>
      expect(screen.getByRole("status")).not.toBeEmptyDOMElement(),
    );
    expect(ownText()).toBe("");
  });
});
