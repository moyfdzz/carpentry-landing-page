import { site } from "@config/site.js";
import { buildSecurityTxt } from "@utils/security.js";

/**
 * security.txt (RFC 9116): how to report a security problem. It is written at build time, so
 * every build renews its expiry date.
 * @returns {Response} The security.txt file.
 */
export function GET() {
  const text = buildSecurityTxt({
    base: site.url,
    email: site.email,
    contactPath: "/contacto",
    now: new Date(),
  });
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
