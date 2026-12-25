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
 * @property {string} phone Phone number as typed, with or without a country prefix, spaces or
 *   dashes.
 * @property {string} message What the visitor has in mind; required.
 * @property {ContactMethod} method How the visitor wants to be contacted.
 */

/** @typedef {"name" | "email" | "phone" | "message"} ContactField */

/**
 * @typedef {"nameRequired" | "nameTooLong" | "emailRequired" | "emailInvalid" | "phoneRequired"
 *   | "phoneInvalid" | "messageRequired" | "messageTooLong"} ContactError
 */

/** Fields in the order the form shows them, so the first error gets the focus. */
export const FIELD_ORDER = /** @type {ContactField[]} */ ([
  "name",
  "email",
  "phone",
  "message",
]);

/**
 * Cleans a phone number. Spaces, dashes, dots and parentheses are ignored. A Mexican number comes
 * back as its 10 digits, whichever way it was written: with `+52`, `52` or `0052` (and the `1`
 * that mobile numbers had after it until 2019), or with the old `044`, `045` and `01` prefixes. A
 * number of another country, written with `+` or `00` and its country code, comes back as `+` and
 * its digits.
 * @param {string} value The phone number as typed.
 * @returns {string} The 10 digits, for example `8112345678`, or `+` and the digits of a number of
 *   another country; anything else comes back cleaned but not shortened, so it fails the check.
 */
export function normalizePhone(value) {
  // People of some countries write the zero of a local call after the country code, as in
  // `+44 (0)20 …`: it is not dialled from abroad.
  const dialled = /^\s*(\+|00)/.test(value)
    ? value.replace(/\(\s*0\s*\)/, "")
    : value;
  const cleaned = dialled.replace(/[\s().-]/g, "").replace(/^00/, "+");
  const mexican =
    /^\+?521?(\d{10})$/.exec(cleaned) ??
    /^(?:04[45]|01)(\d{10})$/.exec(cleaned);
  return mexican ? mexican[1] : cleaned;
}

/**
 * Whether a phone number is a Mexican number of 10 digits, however it was written, or a number
 * of another country with `+` and its country code (8 to 15 digits, as the E.164 standard says).
 * @param {string} value The phone number as typed.
 * @returns {boolean} True when it is valid.
 */
export function isValidPhone(value) {
  const phone = normalizePhone(value);
  // A `+52` that is still there was not followed by 10 digits.
  return /^\d{10}$/.test(phone) || /^\+(?!52)[1-9]\d{7,14}$/.test(phone);
}

/**
 * A phone number with its country code, as the owner reads it in the email.
 * @param {string} value The phone number as typed; it must be valid.
 * @returns {string} For example `+52 8112345678`, or `+13055550123` for another country.
 */
export function internationalPhone(value) {
  const phone = normalizePhone(value);
  return phone.startsWith("+") ? phone : `+52 ${phone}`;
}

/**
 * Whether an email looks like `name@domain.tld`. Every part of the domain between dots must
 * have something, so `name@gmail..com` is not valid.
 * @param {string} value The email.
 * @returns {boolean} True when it looks valid.
 */
export function isValidEmail(value) {
  return (
    value.length <= EMAIL_MAX_LENGTH &&
    /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(value)
  );
}

/** Characters left at which the message counter speaks to screen readers, nearest first. */
const COUNTER_STEPS = [0, 10, 20, 50, 100];

/**
 * What the message counter should say aloud, so a screen reader hears the limit coming without
 * a word on every key. It speaks when the message grows past a step, also when a paste jumps
 * over several of them at once.
 * @param {number} length Characters of the message now.
 * @param {number} previous Characters of the message before this change.
 * @returns {{ kind: "left", count: number } | { kind: "over" } | null} The characters left
 *   after passing a step, that the limit was passed, or null when there is nothing to say.
 */
export function counterAnnouncement(length, previous) {
  const left = MESSAGE_MAX_LENGTH - length;
  if (left < 0) return { kind: "over" };
  const before = MESSAGE_MAX_LENGTH - previous;
  const passed = COUNTER_STEPS.some((step) => left <= step && before > step);
  return passed ? { kind: "left", count: left } : null;
}

/**
 * Validates the contact form. The name and the message are always required, the phone is
 * required for WhatsApp and calls, the email for email, and each one must be well formed when
 * it is filled in.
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

  const message = values.message.trim();
  if (!message) errors.message = "messageRequired";
  else if (message.length > MESSAGE_MAX_LENGTH) {
    errors.message = "messageTooLong";
  }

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
