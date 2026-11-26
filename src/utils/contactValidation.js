/**
 * Validation of the contact form. Pure functions with no browser and no copy: they return error
 * codes, and the form shows the text of each code from `es.contact.errors`.
 * @module utils/contactValidation
 */

/** Longest name accepted, in characters. */
export const NAME_MAX_LENGTH = 100;

/** Longest email accepted, in characters (the limit of the email standard). */
export const EMAIL_MAX_LENGTH = 254;

/** Longest message accepted, in characters. */
export const MESSAGE_MAX_LENGTH = 1000;

/** Contact methods the visitor can pick, in the order the form shows them. */
export const CONTACT_METHODS = /** @type {const} */ ([
  "email",
  "whatsapp",
  "phone",
]);

/** @typedef {(typeof CONTACT_METHODS)[number]} ContactMethod */

/**
 * @typedef {object} ContactValues
 * @property {string} name Full name.
 * @property {string} email Email address; may be empty when the visitor wants a call or WhatsApp.
 * @property {string} phone Phone number as typed, with or without `+52`, spaces or dashes.
 * @property {string} message What the visitor has in mind; optional.
 * @property {ContactMethod} method How the visitor wants to be contacted.
 * @property {boolean} consent Whether the visitor accepted the privacy notice.
 */

/** @typedef {"name" | "email" | "phone" | "message" | "consent"} ContactField */

/**
 * @typedef {"nameRequired" | "nameTooLong" | "emailRequired" | "emailInvalid" | "phoneRequired"
 *   | "phoneInvalid" | "messageTooLong" | "consentRequired"} ContactError
 */

/** Fields in the order the form shows them, so the first error gets the focus. */
export const FIELD_ORDER = /** @type {ContactField[]} */ ([
  "name",
  "email",
  "phone",
  "message",
  "consent",
]);

/**
 * Cleans a Mexican phone number to its 10 digits. Spaces, dashes, dots and parentheses are
 * ignored, and a `+52` or `52` country prefix is removed.
 * @param {string} value The phone number as typed.
 * @returns {string} The 10 digits, for example `8112345678`; anything else comes back cleaned
 *   but not shortened, so it fails the check.
 */
export function normalizePhone(value) {
  const cleaned = value.replace(/[\s().-]/g, "");
  const withoutPlus = cleaned.startsWith("+") ? cleaned.slice(1) : cleaned;
  return /^52\d{10}$/.test(withoutPlus) ? withoutPlus.slice(2) : withoutPlus;
}

/**
 * Whether a phone number is a Mexican number of 10 digits, with or without `+52`.
 * @param {string} value The phone number as typed.
 * @returns {boolean} True when it is valid.
 */
export function isValidPhone(value) {
  return /^\d{10}$/.test(normalizePhone(value));
}

/**
 * Whether an email looks like `name@domain.tld`.
 * @param {string} value The email.
 * @returns {boolean} True when it looks valid.
 */
export function isValidEmail(value) {
  return (
    value.length <= EMAIL_MAX_LENGTH &&
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
  );
}

/**
 * Validates the contact form. The name is always required, the phone is required for WhatsApp
 * and calls, the email for email, and each one must be well formed when it is filled in. The
 * privacy notice must be accepted: the form never sends without that consent.
 * @param {ContactValues} values What the visitor typed.
 * @returns {{ valid: boolean, errors: Partial<Record<ContactField, ContactError>> }} The result
 *   and one error code per wrong field.
 */
export function validateContactForm(values) {
  /** @type {Partial<Record<ContactField, ContactError>>} */
  const errors = {};

  const name = values.name.trim();
  if (!name) errors.name = "nameRequired";
  else if (name.length > NAME_MAX_LENGTH) errors.name = "nameTooLong";

  const email = values.email.trim();
  if (values.method === "email" && !email) errors.email = "emailRequired";
  else if (email && !isValidEmail(email)) errors.email = "emailInvalid";

  const phone = values.phone.trim();
  if (values.method !== "email" && !phone) errors.phone = "phoneRequired";
  else if (phone && !isValidPhone(phone)) errors.phone = "phoneInvalid";

  if (values.message.trim().length > MESSAGE_MAX_LENGTH) {
    errors.message = "messageTooLong";
  }

  if (values.consent !== true) errors.consent = "consentRequired";

  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Finds the service named in a `?servicio=<slug>` address.
 * @param {string} search The query string, for example `?servicio=muebles-a-medida`.
 * @param {string[]} slugs The slugs of the services that exist.
 * @returns {string} The slug, or an empty string when it is missing or unknown.
 */
export function serviceFromSearch(search, slugs) {
  const slug = new URLSearchParams(search).get("servicio") ?? "";
  return slugs.includes(slug) ? slug : "";
}
