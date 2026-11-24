import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const tokensCss = readFileSync(join(root, "src/styles/tokens.css"), "utf8");

/**
 * Lists the files of a folder and its subfolders.
 * @param {string} dir Folder to read.
 * @returns {string[]} Full paths of every file.
 */
function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? listFiles(join(dir, entry.name))
      : [join(dir, entry.name)],
  );
}

describe("fonts", () => {
  it("uses Fraunces for headings and Inter for text, with a fallback each", () => {
    expect(tokensCss).toMatch(
      /--font-heading:\s*"Fraunces Variable",[^;]*serif;/,
    );
    expect(tokensCss).toMatch(
      /--font-body:\s*"Inter Variable",[^;]*sans-serif;/,
    );
  });

  it("is self-hosted: no source file asks Google for a font", () => {
    const files = listFiles(join(root, "src")).filter(
      (file) => !file.endsWith("fonts.test.js"),
    );
    const offenders = files.filter((file) =>
      /fonts\.googleapis\.com|fonts\.gstatic\.com|use\.typekit\.net|fonts\.bunny\.net|font-awesome\/[\d.]+\/css/.test(
        readFileSync(file, "utf8"),
      ),
    );
    expect(offenders).toEqual([]);
  });

  it("does not name the old fonts anywhere", () => {
    const files = listFiles(join(root, "src")).filter(
      (file) =>
        /\.(css|astro|js|jsx)$/.test(file) && !file.endsWith("fonts.test.js"),
    );
    const offenders = files.filter((file) =>
      /Merriweather|Poppins/.test(readFileSync(file, "utf8")),
    );
    expect(offenders).toEqual([]);
  });
});
