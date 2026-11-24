/**
 * Years of experience to show, written as "more than": the real number of years rounded down to
 * a multiple of five (1999 gives 25 in 2026 and 30 in 2029). It is always true and it does not
 * need a change every January.
 * @param {number} foundedYear Year the workshop started.
 * @param {Date} [now] The date to count to; today by default.
 * @returns {number} Years to show, a multiple of five.
 */
export function experienceYears(foundedYear, now = new Date()) {
  const years = Math.max(0, now.getFullYear() - foundedYear);
  return Math.floor(years / 5) * 5;
}

/**
 * Year to show in the copyright line.
 * @param {Date} [now] The date to use; today by default.
 * @returns {number} The current year.
 */
export function currentYear(now = new Date()) {
  return now.getFullYear();
}
