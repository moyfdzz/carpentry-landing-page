import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const guide = readFileSync(join(process.cwd(), "docs/ai-images.md"), "utf8");

// Every image of the plan: the home hero (two crops), the about image, the eight services, the
// contact image and the sharing image.
const files = [
  "hero.webp",
  "hero-mobile.webp",
  "about.webp",
  "servicio-muebles-a-medida.webp",
  "servicio-oficina.webp",
  "servicio-hogar.webp",
  "servicio-fabricacion.webp",
  "servicio-restauracion.webp",
  "servicio-pintura.webp",
  "servicio-reparacion.webp",
  "servicio-instalacion.webp",
  "contacto.webp",
  "og-image.jpg",
];

/**
 * The text between two headings of the guide.
 * @param {string} from Heading that starts the section.
 * @param {string} to Heading that ends it.
 * @returns {string} The section text.
 */
function section(from, to) {
  const start = guide.indexOf(from);
  const end = guide.indexOf(to, start + from.length);
  expect(start, `heading "${from}" exists`).toBeGreaterThanOrEqual(0);
  expect(end, `heading "${to}" exists`).toBeGreaterThan(start);
  return guide.slice(start, end);
}

describe("AI images guide", () => {
  const prompts = section(
    "### Valores de `[DESCRIPCIÓN]` para cada imagen",
    "## Lista de revisión de cada imagen",
  );
  const alts = section(
    "### Borradores de texto alternativo",
    "## Tabla de licencias y origen",
  );
  const licences = section(
    "## Tabla de licencias y origen",
    "## Si algo sale mal",
  );

  it("has a prompt for every image of the plan", () => {
    for (const file of files) {
      const block = new RegExp(
        `\\*\\*\`${file.replace(".", "\\.")}\`\\*\\*[^\\n]*\\n\\n\`\`\`\\n[^\`]{30,}\`\`\``,
      );
      expect(prompts, `prompt of ${file}`).toMatch(block);
    }
  });

  it("lists every image in the file table and the licence table", () => {
    for (const file of files) {
      expect(licences, `licence row of ${file}`).toContain(`\`${file}\``);
      expect(guide, `file table row of ${file}`).toContain(`| \`${file}\``);
    }
  });

  it("proposes a Spanish alt text for every image except the sharing one", () => {
    for (const file of files.filter((name) => name !== "og-image.jpg")) {
      expect(alts, `alt of ${file}`).toContain(`\`${file}\``);
    }
  });

  it("keeps the style rules: no text, no faces, no green, one palette", () => {
    const template = section("## Plantilla de prompt", "## Cómo generar");
    expect(template).toContain("no text, no logos");
    expect(template).toContain("no visible faces");
    expect(template).toContain("no green tones");
    expect(guide).not.toMatch(/forest[- ]green|verde bosque/i);
  });
});
