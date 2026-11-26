import { useEffect, useState } from "react";
import {
  CONTACT_METHODS,
  FIELD_ORDER,
  normalizePhone,
  serviceFromSearch,
  validateContactForm,
} from "../utils/contactValidation.js";
import SuccessDialog from "./SuccessDialog.jsx";

const ENDPOINT = "https://api.web3forms.com/submit";

/** @typedef {import("../utils/contactValidation.js").ContactField} ContactField */
/** @typedef {import("../utils/contactValidation.js").ContactError} ContactError */
/** @typedef {import("../utils/contactValidation.js").ContactMethod} ContactMethod */

/**
 * @typedef {object} ContactFormProps
 * @property {typeof import("../copy/es.js").es.contact.form} copy Texts of the form.
 * @property {string} web3formsKey Public Web3Forms access key; empty when it is not set, and
 *   then the form offers WhatsApp instead of sending.
 * @property {string} siteName Business name, the sender name of the email.
 * @property {{ slug: string, name: string }[]} services Services to pick from.
 * @property {string} whatsappUrl WhatsApp link offered when the form cannot send.
 * @property {import("react").ReactNode} [successIcon] Icon of the confirmation dialog.
 */

/**
 * The contact form: inline accessible errors, a sending state, a confirmation dialog and a
 * WhatsApp way out when sending fails. It only sends through JavaScript, so the visitor never
 * leaves the site for a Web3Forms page.
 * @param {ContactFormProps} props What the form needs.
 * @returns {import("react").JSX.Element} The form.
 */
export default function ContactForm({
  copy,
  web3formsKey,
  siteName,
  services,
  whatsappUrl,
  successIcon,
}) {
  const [values, setValues] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
    method: /** @type {ContactMethod} */ ("email"),
    service: "",
    consent: false,
  });
  const [errors, setErrors] = useState(
    /** @type {Partial<Record<ContactField, ContactError>>} */ ({}),
  );
  const [status, setStatus] = useState(
    /** @type {"idle" | "sending" | "success" | "error" | "unavailable"} */ (
      "idle"
    ),
  );
  // False in the HTML of the build: the button stays off until React runs in the browser.
  const [enhanced, setEnhanced] = useState(false);

  useEffect(() => {
    // Runs once in the browser: the build cannot know the query of the address.
    /* eslint-disable react-hooks/set-state-in-effect */
    setEnhanced(true);
    const service = serviceFromSearch(
      window.location.search,
      services.map((item) => item.slug),
    );
    if (service) setValues((current) => ({ ...current, service }));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [services]);

  /**
   * Updates one value and clears the error of that field.
   * @param {keyof typeof values} field The field name.
   * @param {string | boolean} value The new value; a boolean for the consent box.
   */
  const update = (field, value) => {
    setValues((current) => ({ ...current, [field]: value }));
    // An old failure message would sit next to a form that may now be fine.
    setStatus((current) =>
      current === "error" || current === "unavailable" ? "idle" : current,
    );
    setErrors((current) => {
      const next = { ...current };
      delete next[/** @type {ContactField} */ (field)];
      // A new method changes which of email and phone is required.
      if (field === "method") {
        delete next.email;
        delete next.phone;
      }
      return next;
    });
  };

  /**
   * Validates, then sends the form to Web3Forms without leaving the page.
   * @param {import("react").SyntheticEvent<HTMLFormElement>} event The submit event.
   */
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (status === "sending") return;
    const result = validateContactForm(values);
    setErrors(result.errors);
    if (!result.valid) {
      setStatus("idle");
      const first = FIELD_ORDER.find((field) => result.errors[field]);
      const input = first && document.getElementById(first);
      if (input) {
        // Centred, so the fixed header never covers the field with the error.
        input.focus({ preventScroll: true });
        input.scrollIntoView?.({ block: "center" });
      }
      return;
    }
    if (!web3formsKey) {
      setStatus("unavailable");
      return;
    }

    const form = event.currentTarget;
    const botcheck = /** @type {HTMLInputElement | null} */ (
      form.elements.namedItem("botcheck")
    );
    const name = values.name.trim();
    const email = values.email.trim();
    const phone = values.phone.trim();
    setStatus("sending");
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          access_key: web3formsKey,
          subject: `${copy.subject}: ${name}`,
          from_name: siteName,
          name,
          // Web3Forms uses `email` as the reply-to: an empty one is left out, not sent blank.
          ...(email && { email }),
          ...(phone && { phone: `+52 ${normalizePhone(phone)}` }),
          contact_method: copy.methods[values.method],
          service:
            services.find((item) => item.slug === values.service)?.name ?? "",
          message: values.message.trim(),
          // The email keeps a record of what the visitor accepted.
          privacy_consent: copy.consent,
          botcheck: botcheck?.checked ?? false,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success) {
        setStatus("success");
        setValues((current) => ({
          ...current,
          name: "",
          email: "",
          phone: "",
          message: "",
          // A new message asks for consent again.
          consent: false,
        }));
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  /**
   * Attributes that tie a field to its hint and its error, for screen readers.
   * @param {ContactField} field The field name.
   * @param {string} [hint] Id of a hint that is always shown.
   * @returns {{ "aria-invalid": boolean, "aria-describedby"?: string }} The attributes.
   */
  const aria = (field, hint) => {
    const ids = [errors[field] && `${field}-error`, hint].filter(Boolean);
    return {
      "aria-invalid": Boolean(errors[field]),
      "aria-describedby": ids.length ? ids.join(" ") : undefined,
    };
  };

  /**
   * The error of a field, if it has one.
   * @param {ContactField} field The field name.
   * @returns {import("react").JSX.Element | null} The message.
   */
  const error = (field) => {
    const code = errors[field];
    return code ? (
      <p id={`${field}-error`} className="cf__error">
        {copy.errors[code]}
      </p>
    ) : null;
  };

  /**
   * A link to WhatsApp after a message about the form.
   * @param {string} text The message.
   * @returns {import("react").JSX.Element} The paragraph.
   */
  const fallback = (text) => (
    <p className="cf__message">
      {text}{" "}
      <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
        {copy.whatsappCta}
      </a>
    </p>
  );

  const phoneRequired = values.method !== "email";
  const sending = status === "sending";

  return (
    <form
      id="contact-form"
      className="cf"
      noValidate
      onSubmit={handleSubmit}
      aria-busy={sending}
    >
      {/* Spam trap: hidden from people and screen readers, filled in by bots. */}
      <div className="cf__trap" aria-hidden="true">
        <input
          type="checkbox"
          name="botcheck"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="cf__field">
        <input
          type="text"
          id="name"
          name="name"
          placeholder=" "
          autoComplete="name"
          required
          value={values.name}
          onChange={(event) => update("name", event.target.value)}
          {...aria("name")}
        />
        <label htmlFor="name">{copy.name}</label>
        {error("name")}
      </div>

      <div className="cf__field cf__field--select">
        <label htmlFor="contact-method">{copy.method}</label>
        <select
          id="contact-method"
          name="contact_method"
          value={values.method}
          onChange={(event) => update("method", event.target.value)}
        >
          {CONTACT_METHODS.map((method) => (
            <option key={method} value={method}>
              {copy.methods[method]}
            </option>
          ))}
        </select>
      </div>

      <div className="cf__field">
        <input
          type="email"
          id="email"
          name="email"
          placeholder=" "
          autoComplete="email"
          required={!phoneRequired}
          value={values.email}
          onChange={(event) => update("email", event.target.value)}
          {...aria("email")}
        />
        <label htmlFor="email">{copy.email}</label>
        {error("email")}
      </div>

      <div className="cf__field">
        <input
          type="tel"
          id="phone"
          name="phone"
          placeholder=" "
          autoComplete="tel"
          inputMode="tel"
          required={phoneRequired}
          value={values.phone}
          onChange={(event) => update("phone", event.target.value)}
          {...aria("phone", "phone-hint")}
        />
        <label htmlFor="phone">
          {phoneRequired ? copy.phoneRequired : copy.phone}
        </label>
        <p id="phone-hint" className="cf__hint">
          {copy.phoneHint}
        </p>
        {error("phone")}
      </div>

      <div className="cf__field cf__field--select">
        <label htmlFor="service">{copy.service}</label>
        <select
          id="service"
          name="service"
          value={values.service}
          onChange={(event) => update("service", event.target.value)}
        >
          <option value="">{copy.servicePlaceholder}</option>
          {services.map((service) => (
            <option key={service.slug} value={service.slug}>
              {service.name}
            </option>
          ))}
        </select>
      </div>

      <div className="cf__field">
        <textarea
          id="message"
          name="message"
          placeholder=" "
          rows={5}
          value={values.message}
          onChange={(event) => update("message", event.target.value)}
          {...aria("message")}
        />
        <label htmlFor="message">{copy.message}</label>
        {error("message")}
      </div>

      {/* A line about the data with a link to the privacy notice, then the consent the form
          cannot be sent without. */}
      <div className="cf__privacy">
        <p className="cf__note">
          {copy.privacyNotice}{" "}
          <a
            href="/aviso-de-privacidad"
            target="_blank"
            rel="noopener noreferrer"
          >
            {copy.privacyLink} {copy.privacyLinkNewTab}
          </a>
        </p>
        <div className="cf__consent">
          <input
            type="checkbox"
            id="consent"
            name="consent"
            required
            checked={values.consent}
            onChange={(event) => update("consent", event.target.checked)}
            {...aria("consent")}
          />
          <label htmlFor="consent">{copy.consent}</label>
        </div>
        {error("consent")}
      </div>

      <button
        type="submit"
        className="cf__submit"
        disabled={sending || !enhanced}
      >
        {sending ? copy.sending : copy.submit}
      </button>

      <noscript>{fallback(copy.noscript)}</noscript>

      <div className="cf__status" role="status" aria-live="polite">
        {status === "error" && fallback(copy.failure)}
        {status === "unavailable" && fallback(copy.unavailable)}
      </div>

      <SuccessDialog
        open={status === "success"}
        title={copy.successTitle}
        message={copy.successMessage}
        closeLabel={copy.close}
        icon={successIcon}
        onClose={() => setStatus("idle")}
      />
    </form>
  );
}
