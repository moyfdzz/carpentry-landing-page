// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { services } from "@data/services.js";

// The social media images made by docs/brand/build_social.mjs, which the owner uploads.
const dir = join(process.cwd(), "docs/brand/social");
/** @type {[name: string, format: string, width: number, height: number][]} */
const kit = [
  ["perfil-1080.png", "png", 1080, 1080],
  ["google-logo-720.png", "png", 720, 720],
  ["facebook-portada-1640x624.jpg", "jpeg", 1640, 624],
  ["google-portada-1024x576.jpg", "jpeg", 1024, 576],
  ["destacada-muebles-a-medida.png", "png", 1080, 1920],
  ["destacada-restauracion.png", "png", 1080, 1920],
  ["destacada-reparacion.png", "png", 1080, 1920],
  ["destacada-instalacion.png", "png", 1080, 1920],
  ["destacada-contacto.png", "png", 1080, 1920],
];

describe("social media kit", () => {
  it("holds exactly the images of the kit", () => {
    // Only images: the system may leave its own files in a folder the owner browses.
    const images = readdirSync(dir).filter((file) => /\.(png|jpg)$/.test(file));
    expect(images.sort()).toEqual(kit.map(([name]) => name).sort());
  });

  it("draws each service highlight with the icon the site uses", () => {
    const script = readFileSync(
      join(process.cwd(), "docs/brand/build_social.mjs"),
      "utf8",
    );
    const highlights = {
      custom: "muebles-a-medida",
      restoration: "restauracion",
      repair: "reparacion",
      installation: "instalacion",
    };
    for (const [id, name] of Object.entries(highlights)) {
      const icon = services.find((service) => service.id === id)?.icon;
      expect(script).toContain(
        `highlight("destacada-${name}.png", "${icon}");`,
      );
    }
  });

  it.each(kit)(
    "%s is a %s of %i by %i",
    async (name, format, width, height) => {
      const found = await sharp(join(dir, name)).metadata();
      expect([found.format, found.width, found.height]).toEqual([
        format,
        width,
        height,
      ]);
    },
  );

  it("tells the owner about every image", () => {
    const guide = readFileSync(join(process.cwd(), "docs/brand.md"), "utf8");
    for (const [name] of kit) expect(guide, name).toContain(name);
  });
});
