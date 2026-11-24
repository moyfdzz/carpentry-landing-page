import { describe, expect, it } from "vitest";
import { currentYear, experienceYears } from "./experience.js";

// Dates are built from local parts (year, month index, day): a string such as "2029-01-01" is
// midnight UTC and is still 2028 in Mexico.
describe("experienceYears", () => {
  it("rounds the years down to a multiple of five", () => {
    expect(experienceYears(1999, new Date(2026, 10, 23))).toBe(25);
    expect(experienceYears(1999, new Date(2028, 11, 31))).toBe(25);
    expect(experienceYears(1999, new Date(2029, 0, 1))).toBe(30);
  });

  it("is 0 for a young business and never negative", () => {
    expect(experienceYears(2026, new Date(2026, 5, 1))).toBe(0);
    expect(experienceYears(2030, new Date(2026, 5, 1))).toBe(0);
  });

  it("uses today when no date is given", () => {
    expect(experienceYears(1999)).toBe(
      Math.floor((new Date().getFullYear() - 1999) / 5) * 5,
    );
  });
});

describe("currentYear", () => {
  it("is the year of the date", () => {
    expect(currentYear(new Date(2031, 2, 4))).toBe(2031);
  });
});
