import { describe, expect, it } from "vitest";
import {
  DEFAULT_PHONE_COUNTRY,
  PHONE_CODES,
  phoneCountries,
} from "./phoneCountries.js";

describe("phoneCountries", () => {
  const countries = phoneCountries();

  it("lists every country once, with a real name in Spanish", () => {
    expect(countries).toHaveLength(Object.keys(PHONE_CODES).length);
    expect(new Set(countries.map((item) => item.iso)).size).toBe(
      countries.length,
    );
    expect(new Set(countries.map((item) => item.name)).size).toBe(
      countries.length,
    );
    for (const { iso, name } of countries) {
      // Without language data the name would be the code itself.
      expect(name, iso).not.toBe(iso);
      expect(name.length, iso).toBeGreaterThan(2);
    }
    const byIso = Object.fromEntries(
      countries.map((item) => [item.iso, item.name]),
    );
    expect(byIso.MX).toBe("México");
    expect(byIso.US).toBe("Estados Unidos");
    expect(byIso.ES).toBe("España");
  });

  it("has Mexico, the default, with its code", () => {
    expect(DEFAULT_PHONE_COUNTRY).toBe("MX");
    expect(PHONE_CODES[DEFAULT_PHONE_COUNTRY]).toBe("52");
  });

  it("gives every country a calling code of one to three digits", () => {
    for (const [iso, code] of Object.entries(PHONE_CODES)) {
      expect(iso).toMatch(/^[A-Z]{2}$/);
      expect(code, iso).toMatch(/^[1-9]\d{0,2}$/);
    }
    expect(PHONE_CODES.US).toBe("1");
    expect(PHONE_CODES.CA).toBe("1");
    expect(PHONE_CODES.ES).toBe("34");
    expect(PHONE_CODES.GB).toBe("44");
  });

  it("sorts them by name the Spanish way, accents included", () => {
    const names = countries.map((item) => item.name);
    const collator = new Intl.Collator("es-MX");
    expect(names).toEqual([...names].sort(collator.compare));
    // "Á" sorts with "A", not after "Z".
    expect(names.indexOf("Austria")).toBeLessThan(names.indexOf("Bélgica"));
    expect(names.indexOf("México")).toBeLessThan(names.indexOf("Noruega"));
  });
});
