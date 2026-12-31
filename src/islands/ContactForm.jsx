import { useEffect, useRef, useState } from "react";
import {
  CAPTCHA_FIELD,
  CAPTCHA_SITE_KEY,
  captchaSize,
  loadCaptcha,
} from "../utils/captcha.js";
import {
  CONTACT_METHODS,
  FIELD_ORDER,
  MESSAGE_MAX_LENGTH,
  counterAnnouncement,
  internationalPhone,
  serviceFromSearch,
  validateContactForm,
} from "../utils/contactValidation.js";
import SuccessDialog from "./SuccessDialog.jsx";

const ENDPOINT = "https://api.web3forms.com/submit";
// How long a send may take before the form gives up and says so.
const SEND_TIMEOUT_MS = 15_000;
// The `name` of each field in the page, to read what was typed before React ran.
const FIELD_NAMES = /** @type {const} */ ({
  name: "name",
  email: "email",
  phone: "phone",
  phoneCountry: "phone_country",
  message: "message",
  method: "contact_method",
  service: "service",
});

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
 * @property {import("../data/phoneCountries.js").PhoneCountry[]} countries Countries of the
 *   phone field, in the order the list shows them.
 * @property {string} defaultCountry ISO code of the country picked when the form opens.
 * @property {string} whatsappUrl WhatsApp link offered when the form cannot send.
 * @property {import("react").ReactNode} [successIcon] Icon of the confirmation dialog.
 */

/**
 * The contact form: inline accessible errors, a sending state with the fields locked, a
 * confirmation dialog and a WhatsApp way out, with what the visitor wrote, when sending fails
 * or takes too long. It only sends through JavaScript, so the visitor never leaves the site for
 * a Web3Forms page. A captcha (hCaptcha, CLB-49) is loaded at the first touch of the form, and
 * nothing is sent without its answer.
 * @param {ContactFormProps} props What the form needs.
 * @returns {import("react").JSX.Element} The form.
 */
export default function ContactForm({
  copy,
  web3formsKey,
  siteName,
  services,
  countries,
  defaultCountry,
  whatsappUrl,
  successIcon,
}) {
  const [values, setValues] = useState({
    name: "",
    email: "",
    phone: "",
    phoneCountry: defaultCountry,
    message: "",
    method: /** @type {ContactMethod} */ ("email"),
    service: "",
  });
  const [errors, setErrors] = useState(
    /** @type {Partial<Record<ContactField, ContactError>>} */ ({}),
  );
  const [status, setStatus] = useState(
    /**
     * @type {"idle" | "sending" | "success" | "error" | "unavailable" | "timeout"
     *   | "captcha"}
     */ ("idle"),
  );
  // True after a send that was stopped because the captcha had no answer yet.
  const [captchaMissing, setCaptchaMissing] = useState(false);
  // Where hCaptcha draws its widget, and what it gave back: the widget's id, the answer of
  // the visitor (empty until they pass, and again once it is used or too old) and whether it
  // said it cannot work. None of them changes what the form shows, so they are not state.
  const captchaRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const captchaJob = useRef(/** @type {Promise<boolean> | null} */ (null));
  const captchaApi = useRef(
    /** @type {import("../utils/captcha.js").CaptchaApi | null} */ (null),
  );
  const captchaWidget = useRef(/** @type {string | undefined} */ (undefined));
  const captchaToken = useRef("");
  const captchaBroken = useRef(false);
  // True once the form has asked for the captcha by itself: a blocked script is not asked for
  // again at every key, only when the visitor sends.
  const captchaAsked = useRef(false);
  // True once the widget is in the page.
  const captchaDrawn = useRef(false);
  // What the message counter says aloud after the last change to the message.
  const [spoken, setSpoken] = useState(
    /** @type {ReturnType<typeof counterAnnouncement>} */ (null),
  );
  // Counts the sends that did not work, so each one brings its message back into view.
  const [failures, setFailures] = useState(0);
  // What had the focus when the form was sent: a locked field loses it.
  const senderRef = useRef(/** @type {HTMLElement | null} */ (null));
  const formRef = useRef(/** @type {HTMLFormElement | null} */ (null));
  const messageRef = useRef(/** @type {HTMLParagraphElement | null} */ (null));
  // False in the HTML of the build: the button stays off until React runs in the browser.
  const [enhanced, setEnhanced] = useState(false);

  useEffect(() => {
    // Runs once in the browser: the build cannot know the query of the address.
    /* eslint-disable react-hooks/set-state-in-effect */
    setEnhanced(true);
    const slugs = services.map((item) => item.slug);
    // The fields are in the page before React runs, and on a slow phone the visitor may have
    // typed in them already (or the browser filled them in again after a reload). React leaves
    // those values alone until its first update, which would wipe them: take them as the state.
    const typed = /** @type {Record<keyof typeof FIELD_NAMES, string>} */ ({});
    for (const field of typedKeys(FIELD_NAMES)) {
      const control = formRef.current?.elements.namedItem(FIELD_NAMES[field]);
      if (
        control instanceof HTMLInputElement ||
        control instanceof HTMLTextAreaElement ||
        control instanceof HTMLSelectElement
      ) {
        typed[field] = control.value;
        // A browser may bring a field back locked after a reload in the middle of a send
        // (Firefox does), and React would not unlock what it never locked.
        control.disabled = false;
      } else {
        typed[field] = "";
      }
    }
    const method = CONTACT_METHODS.find((item) => item === typed.method);
    // The visitor's own pick wins over the service of the address.
    const service = slugs.includes(typed.service)
      ? typed.service
      : serviceFromSearch(window.location.search, slugs);
    setValues((current) => ({
      name: typed.name || current.name,
      email: typed.email || current.email,
      phone: typed.phone || current.phone,
      phoneCountry: countries.some((item) => item.iso === typed.phoneCountry)
        ? typed.phoneCountry
        : current.phoneCountry,
      message: typed.message || current.message,
      method: method ?? current.method,
      service: service ?? current.service,
    }));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [services, countries]);

  const failed =
    status === "error" ||
    status === "unavailable" ||
    status === "timeout" ||
    status === "captcha";

  useEffect(() => {
    // The message is under the button, often off screen on a phone, and the button that had
    // the focus was off while sending: bring the message into view and put the focus on it.
    if (!failed) return;
    const message = messageRef.current;
    message?.focus({ preventScroll: true });
    message?.scrollIntoView?.({ block: "center" });
  }, [failed, failures]);

  /**
   * Shows the message of a send that did not work.
   * @param {"error" | "unavailable" | "timeout" | "captcha"} kind Which message.
   */
  const fail = (kind) => {
    setStatus(kind);
    setFailures((count) => count + 1);
  };

  /**
   * Loads the captcha and draws it above the send button, once. It is called at the first touch
   * of the form (`touchCaptcha`), so a visitor who only reads the page never loads it, and
   * again before a send: after a failure it tries once more.
   * @returns {Promise<boolean>} False when the captcha could not be loaded.
   */
  const ensureCaptcha = () => {
    // Without a key the form cannot send, so it has nothing to protect.
    if (!web3formsKey) return Promise.resolve(false);
    captchaAsked.current = true;
    captchaJob.current ??= loadCaptcha()
      .then((api) => {
        const box = captchaRef.current;
        if (!box) return false;
        captchaApi.current = api;
        captchaWidget.current = api.render(box, {
          sitekey: CAPTCHA_SITE_KEY,
          size: captchaSize(formRef.current?.clientWidth ?? 0),
          callback: (token) => {
            captchaToken.current = token;
            captchaBroken.current = false;
            setCaptchaMissing(false);
          },
          "expired-callback": () => {
            captchaToken.current = "";
          },
          "chalexpired-callback": () => {
            captchaToken.current = "";
          },
          "error-callback": () => {
            captchaToken.current = "";
            captchaBroken.current = true;
          },
        });
        captchaDrawn.current = true;
        return true;
      })
      .catch(() => {
        captchaJob.current = null;
        return false;
      });
    return captchaJob.current;
  };

  /**
   * The first touch of the form loads the captcha. Later touches do nothing, even when that
   * load failed: a script a blocker refuses would be asked for again at every key.
   */
  const touchCaptcha = () => {
    if (!captchaAsked.current) void ensureCaptcha();
  };

  /**
   * Updates one value and clears the error of that field.
   * @param {keyof typeof values} field The field name.
   * @param {string} value The new value.
   */
  const update = (field, value) => {
    if (field === "message") {
      setSpoken(
        counterAnnouncement(value.trim().length, values.message.trim().length),
      );
    }
    touchCaptcha();
    setValues((current) => ({ ...current, [field]: value }));
    // An old failure message would sit next to a form that may now be fine.
    setStatus((current) =>
      current === "error" ||
      current === "unavailable" ||
      current === "timeout" ||
      current === "captcha"
        ? "idle"
        : current,
    );
    setErrors((current) => {
      const next = { ...current };
      delete next[/** @type {ContactField} */ (field)];
      // A new method changes which of email and phone is required.
      if (field === "method") {
        delete next.email;
        delete next.phone;
      }
      // The phone is checked against its country.
      if (field === "phoneCountry") delete next.phone;
      return next;
    });
  };

  // Calling code of the country picked for the phone.
  const phoneCode = countries.find(
    (item) => item.iso === values.phoneCountry,
  )?.code;

  /**
   * Validates, then sends the form to Web3Forms without leaving the page.
   * @param {import("react").SyntheticEvent<HTMLFormElement>} event The submit event.
   */
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (status === "sending") return;
    const result = validateContactForm({ ...values, phoneCode });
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
      fail("unavailable");
      return;
    }

    // Read now: the event has no form any more once the captcha has been waited for.
    const form = event.currentTarget;
    senderRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (!captchaToken.current) {
      // The visitor may send before the captcha is there (a form the browser filled in again,
      // a slow connection), and a captcha that could not load gets one more try. The wait can
      // take seconds: the form says it is working, and a second press does nothing.
      if (!captchaDrawn.current) setStatus("sending");
      const loaded = await ensureCaptcha();
      if (!loaded || (!captchaToken.current && captchaBroken.current)) {
        // A widget that said it cannot work starts again, so the next try is a fresh one.
        if (loaded) {
          captchaBroken.current = false;
          captchaApi.current?.reset(captchaWidget.current);
        }
        // No captcha, no send: WhatsApp is the way out, with what the visitor wrote.
        fail("captcha");
        return;
      }
    }
    if (!captchaToken.current) {
      setStatus("idle");
      setCaptchaMissing(true);
      const widget = captchaRef.current?.querySelector("iframe");
      widget?.focus({ preventScroll: true });
      captchaRef.current?.scrollIntoView?.({ block: "center" });
      return;
    }
    const botcheck = /** @type {HTMLInputElement | null} */ (
      form.elements.namedItem("botcheck")
    );
    const name = values.name.trim();
    const email = values.email.trim();
    const phone = values.phone.trim();
    setStatus("sending");
    // Web3Forms may never answer: without a limit the form would say "sending" for ever.
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, SEND_TIMEOUT_MS);
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        signal: controller.signal,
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
          ...(phone && { phone: internationalPhone(phone, phoneCode) }),
          contact_method: copy.methods[values.method],
          service:
            services.find((item) => item.slug === values.service)?.name ?? "",
          message: values.message.trim(),
          botcheck: botcheck?.checked ?? false,
          [CAPTCHA_FIELD]: captchaToken.current,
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
        }));
      } else {
        // The limit can also pass while the answer is still arriving.
        fail(timedOut ? "timeout" : "error");
      }
    } catch {
      // After the limit nobody knows whether the message arrived, and the text says so.
      fail(timedOut ? "timeout" : "error");
    } finally {
      clearTimeout(timer);
      // An answer of the captcha is good for one send: the next one needs a new answer.
      captchaToken.current = "";
      captchaApi.current?.reset(captchaWidget.current);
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
   * The WhatsApp link with what the visitor wrote as the text of the chat, one line per field
   * that has something, so a failed send costs no typing.
   * @returns {string} The address.
   */
  const draftUrl = () => {
    const draft = copy.whatsappDraft;
    const lines = [
      [draft.name, values.name],
      [draft.email, values.email],
      // Whole, with its country code, when it is a valid number.
      [draft.phone, internationalPhone(values.phone, phoneCode)],
      [draft.method, copy.methods[values.method]],
      [
        draft.service,
        services.find((item) => item.slug === values.service)?.name ?? "",
      ],
      [draft.message, values.message],
    ]
      .map(([label, value]) => [label, value.trim()])
      .filter(([, value]) => value)
      .map((line) => line.join(" "));
    const text = [draft.intro, ...lines].join("\n");
    return `${whatsappUrl.split("?")[0]}?text=${encodeURIComponent(text)}`;
  };

  /**
   * A link to WhatsApp after a message about the form.
   * @param {string} text The message.
   * @param {boolean} [afterSend] True for the message of a send that did not work: it takes
   *   the focus, and its link carries what the visitor wrote.
   * @returns {import("react").JSX.Element} The paragraph.
   */
  const fallback = (text, afterSend = false) => (
    <p
      className="cf__message"
      ref={afterSend ? messageRef : undefined}
      tabIndex={afterSend ? -1 : undefined}
    >
      {text}{" "}
      <a
        href={afterSend ? draftUrl() : whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        {copy.whatsappCta}
      </a>
    </p>
  );

  const phoneRequired = values.method !== "email";
  const sending = status === "sending";
  const messageLength = values.message.trim().length;
  /**
   * Fills in the numbers of a counter text.
   * @param {string} text A text with `{count}` or `{max}`.
   * @param {number} count The number for `{count}`.
   * @returns {string} The text with its numbers.
   */
  const counted = (text, count) =>
    text
      .replace("{count}", String(count))
      .replace("{max}", String(MESSAGE_MAX_LENGTH));

  return (
    <form
      id="contact-form"
      ref={formRef}
      className="cf"
      noValidate
      onSubmit={handleSubmit}
      // The first touch of the form, with a finger, a mouse or the keyboard, loads the captcha.
      onFocus={touchCaptcha}
      onPointerDown={touchCaptcha}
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
        <label htmlFor="name">{copy.name}</label>
        <input
          type="text"
          id="name"
          name="name"
          autoComplete="name"
          required
          value={values.name}
          onChange={(event) => update("name", event.target.value)}
          disabled={sending}
          {...aria("name")}
        />
        {error("name")}
      </div>

      <div className="cf__field">
        <label htmlFor="contact-method">{copy.method}</label>
        {/* The wrapper draws the arrow of the list, the same in every browser. */}
        <div className="cf__select">
          <select
            id="contact-method"
            name="contact_method"
            value={values.method}
            onChange={(event) => update("method", event.target.value)}
            disabled={sending}
          >
            {CONTACT_METHODS.map((method) => (
              <option key={method} value={method}>
                {copy.methods[method]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="cf__field">
        <label htmlFor="email">
          {phoneRequired ? copy.emailOptional : copy.email}
        </label>
        <input
          type="email"
          id="email"
          name="email"
          autoComplete="email"
          required={!phoneRequired}
          value={values.email}
          onChange={(event) => update("email", event.target.value)}
          disabled={sending}
          {...aria("email")}
        />
        {error("email")}
      </div>

      <div className="cf__field">
        <label htmlFor="phone">
          {phoneRequired ? copy.phoneRequired : copy.phone}
        </label>
        {/* The country and the number side by side; the label above is the number's, and the
            list has its own name for screen readers. */}
        <div className="cf__phone">
          <div className="cf__select">
            <select
              id="phone-country"
              name="phone_country"
              aria-label={copy.phoneCountry}
              value={values.phoneCountry}
              onChange={(event) => update("phoneCountry", event.target.value)}
              disabled={sending}
            >
              {countries.map((country) => (
                <option key={country.iso} value={country.iso}>
                  {copy.phoneCountryOption
                    .replace("{name}", country.name)
                    .replace("{code}", country.code)}
                </option>
              ))}
            </select>
          </div>
          {/* Filled in by the browser with the whole number: one that starts with `+` says its
              own country, so the list is left out of the autofill on purpose. */}
          <input
            type="tel"
            id="phone"
            name="phone"
            autoComplete="tel"
            inputMode="tel"
            required={phoneRequired}
            value={values.phone}
            onChange={(event) => update("phone", event.target.value)}
            disabled={sending}
            {...aria("phone", "phone-hint")}
          />
        </div>
        <p id="phone-hint" className="cf__hint">
          {copy.phoneHint}
        </p>
        {error("phone")}
      </div>

      <div className="cf__field">
        <label htmlFor="service">{copy.service}</label>
        <div className="cf__select">
          <select
            id="service"
            name="service"
            value={values.service}
            onChange={(event) => update("service", event.target.value)}
            disabled={sending}
          >
            <option value="">{copy.servicePlaceholder}</option>
            {services.map((service) => (
              <option key={service.slug} value={service.slug}>
                {service.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="cf__field">
        <label htmlFor="message">{copy.message}</label>
        <textarea
          id="message"
          name="message"
          rows={5}
          required
          value={values.message}
          onChange={(event) => update("message", event.target.value)}
          disabled={sending}
          {...aria("message")}
        />
        {/* Not tied to the field: a description that changes on every key would be read on
            every key. Screen readers hear the steps of the paragraph after it. */}
        <p
          id="message-count"
          className={
            messageLength > MESSAGE_MAX_LENGTH
              ? "cf__hint cf__count cf__count--over"
              : "cf__hint cf__count"
          }
        >
          {counted(copy.counter, messageLength)}
        </p>
        <p className="cf__sr-only" aria-live="polite">
          {spoken?.kind === "left" && counted(copy.counterLeft, spoken.count)}
          {spoken?.kind === "over" && counted(copy.counterOver, 0)}
        </p>
        {error("message")}
      </div>

      {/* hCaptcha draws its checkbox here, in a frame of its own with its own name for screen
          readers. Empty, and out of the layout, until the visitor touches the form. */}
      <div ref={captchaRef} className="cf__captcha" />
      <div className="cf__captcha-error" role="alert">
        {captchaMissing && <p className="cf__error">{copy.captchaRequired}</p>}
      </div>

      {/* The short privacy notice, with the full one at hand before sending, so sending is
          tacit consent to it (LFPDPPP, article 7). */}
      <p className="cf__note">
        {copy.privacyShort} {copy.privacyNote}{" "}
        <a
          href="/aviso-de-privacidad"
          target="_blank"
          rel="noopener noreferrer"
        >
          {copy.privacyLink}{" "}
          {/* Said to screen readers only: the owner chose not to show it (CLB-40). */}
          <span className="cf__sr-only">{copy.privacyLinkNewTab}</span>
        </a>
      </p>

      <button
        type="submit"
        className="cf__submit"
        disabled={sending || !enhanced}
      >
        {sending ? copy.sending : copy.submit}
      </button>

      <noscript>{fallback(copy.noscript)}</noscript>

      <div className="cf__status" role="status" aria-live="polite">
        {status === "error" && fallback(copy.failure, true)}
        {status === "unavailable" && fallback(copy.unavailable, true)}
        {status === "timeout" && fallback(copy.timeout, true)}
        {status === "captcha" && fallback(copy.captchaFailure, true)}
      </div>

      <SuccessDialog
        open={status === "success"}
        title={copy.successTitle}
        message={copy.successMessage}
        closeLabel={copy.close}
        icon={successIcon}
        onClose={() => {
          setStatus("idle");
          // The dialog gives the focus back to what had it when it opened, and that is the
          // page itself when the field or the button was locked: back to where the visitor was.
          if (
            !document.activeElement ||
            document.activeElement === document.body
          )
            senderRef.current?.focus();
        }}
      />
    </form>
  );
}

/**
 * The keys of an object, with their type.
 * @template {object} T
 * @param {T} object The object.
 * @returns {(keyof T)[]} Its keys.
 */
function typedKeys(object) {
  return /** @type {(keyof T)[]} */ (Object.keys(object));
}
