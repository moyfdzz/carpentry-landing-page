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
 * @property {string} [phoneCode] Calling code of the country picked for the phone, without `+`;
 *   Mexico when left out.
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

/** Calling code of Mexico, the country the phone field starts with. */
const MEXICO = "52";

/**
 * Reads a phone number as typed and gives it back whole, with its country code. Spaces, dashes,
 * dots and parentheses are ignored.
 *
 * A number typed with `+` or `00` and a country code says its own country, whatever the country
 * picked in the form. Without one, the number belongs to the picked country: for Mexico it is 10
 * digits, also when written with `52` or with the old `044`, `045` and `01` prefixes (or the `1`
 * that mobile numbers had after `52` until 2019); for another country, the prefix of a local call
 * is dropped, because it is not dialled from abroad (see `nationalNumber`).
 * @param {string} value The phone number as typed.
 * @param {string} callingCode Calling code of the country picked in the form, without `+`.
 * @returns {string} For example `+52 8112345678` or `+12125550100`; an empty string when it is
 *   not a phone number (the E.164 standard allows 8 to 15 digits with the country code).
 */
function fullNumber(value, callingCode) {
  // People of some countries write that zero after the country code, as in `+44 (0)20 …`.
  const dialled = /^\s*(\+|00)/.test(value)
    ? value.replace(/\(\s*0\s*\)/, "")
    : value;
  const cleaned = dialled.replace(/[\s().-]/g, "").replace(/^00/, "+");
  if (cleaned.startsWith("+")) {
    const mexican = /^\+521?(\d{10})$/.exec(cleaned);
    if (mexican) return `+${MEXICO} ${mexican[1]}`;
    // A `+52` that is still there was not followed by 10 digits.
    return /^\+(?!52)[1-9]\d{7,14}$/.test(cleaned) ? cleaned : "";
  }
  if (callingCode === MEXICO) {
    const mexican = /^(?:521?|04[45]|01)?(\d{10})$/.exec(cleaned);
    return mexican ? `+${MEXICO} ${mexican[1]}` : "";
  }
  if (!/^\d+$/.test(cleaned)) return "";
  const full = `+${callingCode}${nationalNumber(cleaned, callingCode)}`;
  return /^\+[1-9]\d{7,14}$/.test(full) ? full : "";
}

/** Calling codes of the countries whose leading zero is part of the number, also from abroad. */
const KEEPS_ZERO = new Set(["39", "378", "225", "242"]);

/**
 * The part of a number that follows the country code, from the digits typed for a country
 * other than Mexico: without the prefix of a local call (a zero in most countries, an 8 in
 * Russia and Kazakhstan), and without the country code when the visitor typed it again after
 * picking the country.
 * @param {string} digits The digits typed, with no `+`.
 * @param {string} callingCode Calling code of the picked country.
 * @returns {string} The national number.
 */
function nationalNumber(digits, callingCode) {
  // The United States, Canada and the Caribbean: always 10 digits after the 1.
  if (callingCode === "1") return digits.replace(/^1(?=\d{10}$)/, "");
  if (callingCode === "7") return digits.replace(/^[78](?=\d{10}$)/, "");
  if (digits.startsWith("0")) {
    return KEEPS_ZERO.has(callingCode) ? digits : digits.slice(1);
  }
  // The country code typed again: what follows must still be long enough to be a number.
  const repeated = digits.startsWith(callingCode)
    ? digits.slice(callingCode.length)
    : "";
  return repeated.length >= 8 ? repeated : digits;
}

/**
 * Whether a phone number is valid for the country picked in the form, or says its own country
 * with `+` or `00` and a country code.
 * @param {string} value The phone number as typed.
 * @param {string} [callingCode] Calling code of the picked country, without `+`; Mexico when
 *   left out.
 * @returns {boolean} True when it is valid.
 */
export function isValidPhone(value, callingCode = MEXICO) {
  return fullNumber(value, callingCode) !== "";
}

/**
 * A phone number with its country code, as the owner reads it in the email.
 * @param {string} value The phone number as typed.
 * @param {string} [callingCode] Calling code of the picked country, without `+`; Mexico when
 *   left out.
 * @returns {string} For example `+52 8112345678`, or `+12125550100` for another country; a
 *   number that is not valid comes back as it was typed.
 */
export function internationalPhone(value, callingCode = MEXICO) {
  return fullNumber(value, callingCode) || value.trim();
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
  else if (phone && !isValidPhone(phone, values.phoneCode)) {
    errors.phone = "phoneInvalid";
  }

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
