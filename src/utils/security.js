/** How long a security.txt stays valid after the build: RFC 9116 asks for less than a year. */
const validDays = 360;

/**
 * Builds the text of `/.well-known/security.txt` (RFC 9116), which says how to report a security
 * problem. The contact is the email when there is one, and the contact page until then.
 * @param {object} options What to write.
 * @param {string} options.base The site address.
 * @param {string | null} options.email Contact email, or null.
 * @param {string} options.contactPath Path of the contact page.
 * @param {Date} options.now Date of the build.
 * @returns {string} The security.txt content.
 */
export function buildSecurityTxt({ base, email, contactPath, now }) {
  const contact = email ? `mailto:${email}` : new URL(contactPath, base).href;
  const expires = new Date(now.getTime() + validDays * 24 * 60 * 60 * 1000);
  expires.setUTCHours(0, 0, 0, 0);
  const canonical = new URL("/.well-known/security.txt", base).href;
  return [
    `Contact: ${contact}`,
    `Expires: ${expires.toISOString()}`,
    "Preferred-Languages: es, en",
    `Canonical: ${canonical}`,
    "",
  ].join("\n");
}
