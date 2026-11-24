import { describe, expect, it } from "vitest";
import { buildSecurityTxt } from "./security.js";

describe("security.txt", () => {
  const options = {
    base: "https://example.com",
    contactPath: "/contacto",
    now: new Date("2026-11-24T15:30:00Z"),
  };

  it("points to the contact page while there is no email", () => {
    const text = buildSecurityTxt({ ...options, email: null });
    expect(text).toContain("Contact: https://example.com/contacto\n");
    expect(text).toContain(
      "Canonical: https://example.com/.well-known/security.txt\n",
    );
  });

  it("uses the email once there is one", () => {
    const text = buildSecurityTxt({ ...options, email: "hola@example.com" });
    expect(text).toContain("Contact: mailto:hola@example.com\n");
  });

  it("expires less than a year after the build, at midnight UTC", () => {
    const text = buildSecurityTxt({ ...options, email: null });
    const expires = new Date(text.match(/^Expires: (.+)$/m)?.[1] ?? "");
    const days = (expires.getTime() - options.now.getTime()) / 86_400_000;
    expect(days).toBeGreaterThan(300);
    expect(days).toBeLessThan(365);
    expect(expires.toISOString()).toMatch(/T00:00:00\.000Z$/);
  });
});
