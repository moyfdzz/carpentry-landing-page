import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const srcDir = join(process.cwd(), "src");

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

// Colors may only be written as values in tokens.css; everything else uses var(--color-...).
const names =
  "white|black|red|gray|grey|blue|green|yellow|orange|purple|pink|brown";
const hexOrFunction =
  /#[0-9a-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch)\(/i;
// In CSS a color name ends a value ("color: white;", "transparent, black)").
const cssName = new RegExp(`\\b(?:${names})\\b(?=\\s*[;,)}"'])`, "i");
// In a script only a quoted name is a color: `red` or `green` are also variable names.
const quotedName = new RegExp(`["'\`]\\s*(?:${names})\\s*["'\`]`, "i");

/**
 * The parts of a file where a color value would be a style: the whole of a stylesheet or a
 * script, and only the style blocks and style attributes of a component (its text may say
 * "green").
 * @param {string} file Full path of the file.
 * @param {string} text The text of the file.
 * @returns {string} The text to scan, without comments.
 */
function styleText(file, text) {
  const parts =
    extname(file) === ".astro"
      ? [
          ...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g),
          ...text.matchAll(/\sstyle=("[^"]*"|\{[^}]*\})/g),
        ].map((match) => match[1])
      : [text];
  return parts
    .join("\n")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
}

/**
 * Whether a line writes a color as a value.
 * @param {string} file Full path of the file.
 * @param {string} line One line of its style text.
 * @returns {boolean} True when the line holds a hard-coded color.
 */
function isColor(file, line) {
  if (hexOrFunction.test(line)) return true;
  return [".js", ".jsx"].includes(extname(file))
    ? quotedName.test(line)
    : cssName.test(line);
}

describe("colors", () => {
  const files = listFiles(srcDir).filter(
    (file) =>
      [".css", ".astro", ".js", ".jsx"].includes(extname(file)) &&
      !file.endsWith("tokens.css") &&
      !/\.test\.jsx?$/.test(file),
  );

  it("finds the stylesheets, components and scripts to check", () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it.each(files.map((file) => [relative(srcDir, file), file]))(
    "%s has no hard-coded color",
    (_name, file) => {
      const found = styleText(file, readFileSync(file, "utf8"))
        .split("\n")
        .filter((line) => isColor(file, line));
      expect(found, `${file}: use a --color-* token`).toEqual([]);
    },
  );

  it("catches the ways a color can be written", () => {
    for (const line of [
      "color: #fff;",
      "color: rgb(0 0 0 / 0.5);",
      "background: linear-gradient(to bottom, transparent, black);",
      "border: 1px solid red;",
    ]) {
      expect(isColor("a.css", line), line).toBe(true);
    }
    expect(isColor("a.js", 'el.style.color = "red";')).toBe(true);
    expect(isColor("a.js", "const [red, green, blue] = channels;")).toBe(false);
    expect(isColor("a.css", "color: var(--color-text);")).toBe(false);
  });
});
