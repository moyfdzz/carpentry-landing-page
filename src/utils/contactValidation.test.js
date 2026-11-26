import { describe, expect, it } from "vitest";
import {
  EMAIL_MAX_LENGTH,
  FIELD_ORDER,
  MESSAGE_MAX_LENGTH,
  NAME_MAX_LENGTH,
  isValidEmail,
  isValidPhone,
  normalizePhone,
  serviceFromSearch,
  validateContactForm,
} from "./contactValidation.js";

/** @type {import("./contactValidation.js").ContactValues} */
const valid = {
  name: "Ana López",
  email: "ana@example.com",
  phone: "",
  message: "Quiero un clóset de pared a pared.",
  method: "email",
  consent: true,
};

describe("normalizePhone", () => {
  it("keeps the 10 digits and drops spaces, dashes, dots and parentheses", () => {
    expect(normalizePhone("81 1234 5678")).toBe("8112345678");
    expect(normalizePhone("(81) 1234-5678")).toBe("8112345678");
    expect(normalizePhone("81.1234.5678")).toBe("8112345678");
  });

  it("removes the +52 or 52 prefix of Mexico, and keeps the +", () => {
    expect(normalizePhone("+52 81 1234 5678")).toBe("8112345678");
    expect(normalizePhone("52 8112345678")).toBe("8112345678");
  });

  it("does not shorten a number that is not Mexican", () => {
    expect(normalizePhone("+1 212 555 0100")).toBe("12125550100");
  });
});

describe("isValidPhone", () => {
  it.each(["8112345678", "+52 81 1234 5678", "(81) 1234-5678"])(
    "accepts %s",
    (phone) => expect(isValidPhone(phone)).toBe(true),
  );

  it.each(["", "12345", "81123456789", "81 1234 abcd", "+1 212 555 0100"])(
    "rejects %s",
    (phone) => expect(isValidPhone(phone)).toBe(false),
  );
});

describe("isValidEmail", () => {
  it("accepts a usual address", () => {
    expect(isValidEmail("ana.lopez+obra@example.com.mx")).toBe(true);
  });

  it.each(["ana", "ana@", "ana@example", "ana @example.com", "@example.com"])(
    "rejects %s",
    (email) => expect(isValidEmail(email)).toBe(false),
  );

  it("rejects an address longer than the standard allows", () => {
    const long = `${"a".repeat(EMAIL_MAX_LENGTH)}@example.com`;
    expect(isValidEmail(long)).toBe(false);
  });
});

describe("validateContactForm", () => {
  it("accepts a complete form", () => {
    expect(validateContactForm(valid)).toEqual({ valid: true, errors: {} });
  });

  it("requires the name and limits its length", () => {
    expect(validateContactForm({ ...valid, name: "  " }).errors.name).toBe(
      "nameRequired",
    );
    expect(
      validateContactForm({ ...valid, name: "a".repeat(NAME_MAX_LENGTH + 1) })
        .errors.name,
    ).toBe("nameTooLong");
  });

  it("requires the email only when the visitor wants an email", () => {
    expect(validateContactForm({ ...valid, email: "" }).errors.email).toBe(
      "emailRequired",
    );
    expect(
      validateContactForm({
        ...valid,
        email: "",
        method: "whatsapp",
        phone: "8112345678",
      }).valid,
    ).toBe(true);
  });

  it("checks an email that is filled in, whatever the method", () => {
    expect(
      validateContactForm({
        ...valid,
        email: "ana@",
        method: "phone",
        phone: "8112345678",
      }).errors.email,
    ).toBe("emailInvalid");
  });

  it.each(/** @type {const} */ (["whatsapp", "phone"]))(
    "requires the phone for %s",
    (method) => {
      expect(validateContactForm({ ...valid, method }).errors.phone).toBe(
        "phoneRequired",
      );
    },
  );

  it("checks a phone that is filled in, even for email", () => {
    expect(validateContactForm({ ...valid, phone: "123" }).errors.phone).toBe(
      "phoneInvalid",
    );
    expect(
      validateContactForm({ ...valid, phone: "+52 81 1234 5678" }).valid,
    ).toBe(true);
  });

  it("leaves the message optional but limits its length", () => {
    expect(validateContactForm({ ...valid, message: "" }).valid).toBe(true);
    expect(
      validateContactForm({
        ...valid,
        message: "a".repeat(MESSAGE_MAX_LENGTH + 1),
      }).errors.message,
    ).toBe("messageTooLong");
  });

  it("never accepts a form without consent to the privacy notice", () => {
    expect(validateContactForm({ ...valid, consent: false })).toEqual({
      valid: false,
      errors: { consent: "consentRequired" },
    });
  });

  it("reports every wrong field at once, in the order of the form", () => {
    const { valid: ok, errors } = validateContactForm({
      name: "",
      email: "",
      phone: "1",
      message: "",
      method: "email",
      consent: false,
    });
    expect(ok).toBe(false);
    expect(Object.keys(errors)).toEqual(["name", "email", "phone", "consent"]);
    expect(FIELD_ORDER.filter((field) => errors[field])).toEqual(
      Object.keys(errors),
    );
  });
});

describe("serviceFromSearch", () => {
  const slugs = ["muebles-a-medida", "reparacion-de-muebles"];

  it("finds a service that exists", () => {
    expect(serviceFromSearch("?servicio=reparacion-de-muebles", slugs)).toBe(
      "reparacion-de-muebles",
    );
  });

  it("ignores a missing or unknown service", () => {
    expect(serviceFromSearch("", slugs)).toBe("");
    expect(serviceFromSearch("?servicio=otro", slugs)).toBe("");
    expect(serviceFromSearch("?service=muebles-a-medida", slugs)).toBe("");
  });
});
