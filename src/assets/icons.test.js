import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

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

// The icons are inline SVGs from Lucide and simple-icons (CLB-13). An icon font downloads every
// icon to show a few, and the old one needed a CDN or a big stylesheet.
describe("icons", () => {
  it("does not depend on Font Awesome", () => {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    const names = Object.keys({
      ...pkg.dependencies,
      ...pkg.devDependencies,
    });
    expect(
      names.filter((name) => /fortawesome|font-?awesome/i.test(name)),
    ).toEqual([]);
  });

  it("uses no Font Awesome class or stylesheet in the source", () => {
    const files = listFiles(join(root, "src")).filter(
      (file) =>
        /\.(css|astro|js|jsx)$/.test(file) && !/\.test\.jsx?$/.test(file),
    );
    const offenders = files.filter((file) =>
      /fortawesome|font-?awesome|\bfa-(?:solid|regular|brands)\b|\bfa[sbr]? fa-/i.test(
        readFileSync(file, "utf8"),
      ),
    );
    expect(offenders).toEqual([]);
  });

  it("serves the favicon from the site, not the old Flaticon image", () => {
    const layout = readFileSync(
      join(root, "src/layouts/BaseLayout.astro"),
      "utf8",
    );
    expect(layout).toContain('href="/favicon.svg"');
    expect(layout).toContain('href="/site.webmanifest"');
    expect(layout).not.toContain("carpentry.png");
  });
});
