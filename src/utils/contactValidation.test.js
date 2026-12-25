import { describe, expect, it } from "vitest";
import {
  EMAIL_MAX_LENGTH,
  MESSAGE_MAX_LENGTH,
  NAME_MAX_LENGTH,
  counterAnnouncement,
  internationalPhone,
  isValidEmail,
  isValidPhone,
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
};

describe("internationalPhone", () => {
  it("writes a Mexican number as +52 and its 10 digits", () => {
    expect(internationalPhone("81 1234 5678")).toBe("+52 8112345678");
    expect(internationalPhone("(81) 1234-5678")).toBe("+52 8112345678");
    expect(internationalPhone("81.1234.5678")).toBe("+52 8112345678");
  });

  it.each([
    ["+52 81 1234 5678", "with its country code"],
    ["52 8112345678", "the same without the +"],
    ["+52 1 81 1234 5678", "the 1 mobile numbers had after +52"],
    ["521 8112345678", "the same without the +"],
    ["0052 81 1234 5678", "the 00 way to write +"],
    ["044 81 1234 5678", "the old local mobile prefix"],
    ["045 81 1234 5678", "the old long-distance mobile prefix"],
    ["01 81 1234 5678", "the old long-distance prefix"],
  ])("reads %s (%s) as the same number", (phone) => {
    expect(internationalPhone(phone)).toBe("+52 8112345678");
  });

  it("keeps a number typed with the + of another country, whatever country is picked", () => {
    expect(internationalPhone("+1 212 555 0100")).toBe("+12125550100");
    expect(internationalPhone("001 (212) 555-0100")).toBe("+12125550100");
    expect(internationalPhone("+1 212 555 0100", "34")).toBe("+12125550100");
    // And a Mexican one typed with +52 while another country is picked.
    expect(internationalPhone("+52 81 1234 5678", "1")).toBe("+52 8112345678");
  });

  it("drops the zero of a local call, which is not dialled from abroad", () => {
    expect(internationalPhone("+44 (0)20 7946 0958")).toBe("+442079460958");
    expect(internationalPhone("0044 (0) 20 7946 0958")).toBe("+442079460958");
    expect(internationalPhone("020 7946 0958", "44")).toBe("+442079460958");
    // Russia and Kazakhstan use an 8 for that.
    expect(internationalPhone("8 912 345 67 89", "7")).toBe("+79123456789");
  });

  it.each([
    ["06 1234 5678", "39", "+390612345678"],
    ["0549 123456", "378", "+3780549123456"],
    ["07 12 34 56 78", "225", "+2250712345678"],
    ["06 123 4567", "242", "+242061234567"],
  ])(
    "keeps the zero of %s, part of the number in the country of code %s",
    (phone, code, full) => {
      expect(internationalPhone(phone, code)).toBe(full);
    },
  );

  it("does not write the country code twice when the visitor types it after picking the country", () => {
    expect(internationalPhone("1 212 555 0100", "1")).toBe("+12125550100");
    expect(internationalPhone("34 612 34 56 78", "34")).toBe("+34612345678");
    expect(internationalPhone("7 912 345 67 89", "7")).toBe("+79123456789");
    // A short number that only starts with the same digits is left whole.
    expect(internationalPhone("34 12 34 56", "34")).toBe("+3434123456");
  });

  it("adds the code of the picked country to a number typed without one", () => {
    expect(internationalPhone("(212) 555-0100", "1")).toBe("+12125550100");
    expect(internationalPhone("612 34 56 78", "34")).toBe("+34612345678");
  });

  it("gives back a number that is not valid as it was typed", () => {
    expect(internationalPhone(" 12345 ")).toBe("12345");
  });
});

describe("isValidPhone", () => {
  it.each([
    "8112345678",
    "+52 81 1234 5678",
    "(81) 1234-5678",
    "+52 1 81 1234 5678",
    "044 81 1234 5678",
    "01 81 1234 5678",
    "0052 81 1234 5678",
    "+1 212 555 0100",
    "+44 20 7946 0958",
    "0034 612 34 56 78",
  ])("accepts %s with Mexico picked", (phone) =>
    expect(isValidPhone(phone)).toBe(true),
  );

  it.each([
    "",
    "12345",
    "81123456789",
    "81 1234 abcd",
    // A +52 with too few or too many digits, a + alone, and codes that do not exist.
    "+52 81 1234 567",
    "+52 81 1234 56789",
    "+",
    "+0 212 555 0100",
    "+1 23456",
    "+1234567890123456",
  ])("rejects %s with Mexico picked", (phone) =>
    expect(isValidPhone(phone)).toBe(false),
  );

  it.each([
    ["212 555 0100", "1"],
    ["612 34 56 78", "34"],
    ["020 7946 0958", "44"],
    ["+52 81 1234 5678", "1"],
  ])("accepts %s with the country of code %s picked", (phone, code) =>
    expect(isValidPhone(phone, code)).toBe(true),
  );

  it.each([
    ["123", "1"],
    ["612 34 abcd", "34"],
    ["1234567890123456", "44"],
    ["", "34"],
  ])("rejects %s with the country of code %s picked", (phone, code) =>
    expect(isValidPhone(phone, code)).toBe(false),
  );
});

describe("isValidEmail", () => {
  it("accepts a usual address", () => {
    expect(isValidEmail("ana.lopez+obra@example.com.mx")).toBe(true);
  });

  it.each([
    "ana",
    "ana@",
    "ana@example",
    "ana @example.com",
    "@example.com",
    // Two dots together, or a dot at either end of the domain.
    "ana@gmail..com",
    "ana@.gmail.com",
    "ana@gmail.com.",
  ])("rejects %s", (email) => expect(isValidEmail(email)).toBe(false));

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

  it("accepts a number of another country for WhatsApp or a call", () => {
    expect(
      validateContactForm({
        ...valid,
        email: "",
        method: "whatsapp",
        phone: "+1 212 555 0100",
      }).valid,
    ).toBe(true);
  });

  it("checks a number without a country code against the picked country", () => {
    const form = {
      ...valid,
      email: "",
      method: /** @type {const} */ ("phone"),
    };
    expect(
      validateContactForm({ ...form, phone: "212 555 0100", phoneCode: "1" })
        .valid,
    ).toBe(true);
    expect(
      validateContactForm({ ...form, phone: "555 0100", phoneCode: "52" })
        .errors.phone,
    ).toBe("phoneInvalid");
  });

  it("requires the message and limits its length", () => {
    expect(
      validateContactForm({ ...valid, message: "  " }).errors.message,
    ).toBe("messageRequired");
    expect(
      validateContactForm({
        ...valid,
        message: "a".repeat(MESSAGE_MAX_LENGTH + 1),
      }).errors.message,
    ).toBe("messageTooLong");
  });

  it("reports every wrong field at once", () => {
    const { valid: ok, errors } = validateContactForm({
      name: "",
      email: "",
      phone: "1",
      message: "",
      method: "email",
    });
    expect(ok).toBe(false);
    expect(Object.keys(errors)).toEqual(["name", "email", "phone", "message"]);
  });
});

describe("counterAnnouncement", () => {
  it("says nothing while the limit is far, or between two steps", () => {
    expect(counterAnnouncement(1, 0)).toBeNull();
    expect(counterAnnouncement(MESSAGE_MAX_LENGTH - 101, 0)).toBeNull();
    expect(
      counterAnnouncement(MESSAGE_MAX_LENGTH - 60, MESSAGE_MAX_LENGTH - 99),
    ).toBeNull();
  });

  it.each([100, 50, 20, 10, 0])("says when %i characters are left", (left) => {
    expect(
      counterAnnouncement(
        MESSAGE_MAX_LENGTH - left,
        MESSAGE_MAX_LENGTH - left - 1,
      ),
    ).toEqual({ kind: "left", count: left });
  });

  it("says what is left when a paste jumps over several steps", () => {
    expect(
      counterAnnouncement(MESSAGE_MAX_LENGTH - 5, MESSAGE_MAX_LENGTH - 60),
    ).toEqual({ kind: "left", count: 5 });
  });

  it("says nothing when the message gets shorter", () => {
    expect(
      counterAnnouncement(MESSAGE_MAX_LENGTH - 50, MESSAGE_MAX_LENGTH - 40),
    ).toBeNull();
  });

  it("says that the limit was passed, the same way for any excess", () => {
    expect(
      counterAnnouncement(MESSAGE_MAX_LENGTH + 1, MESSAGE_MAX_LENGTH),
    ).toEqual({ kind: "over" });
    expect(
      counterAnnouncement(MESSAGE_MAX_LENGTH + 500, MESSAGE_MAX_LENGTH + 499),
    ).toEqual({ kind: "over" });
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
