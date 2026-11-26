// Builds the social media images (CLB-29) from the logo, the hero photo and the Lucide icons.
// Run it again after the logo, the colors or the hero photo change:
//
//   node docs/brand/build_social.mjs
//
// It uses sharp (a dev dependency) and the icons of lucide-static. docs/brand.md says where
// each file goes.
import { Buffer } from "node:buffer";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import sharp from "sharp";
import { readColorTokens } from "../../src/utils/contrast.js";

const root = process.cwd();
const brand = join(root, "src/assets/brand");
const out = join(root, "docs/brand/social");
const tokens = readColorTokens(
  readFileSync(join(root, "src/styles/tokens.css"), "utf8"),
);
// How much of the dark ink brown covers the photo, so the cream logo reads on a bright wall.
const shade = 0.68;

/**
 * Draws a vector at a given width, sharp at that size.
 * @param {string | Buffer} svg The SVG text.
 * @param {number} natural Width the SVG declares.
 * @param {number} width Width wanted, in pixels.
 * @returns {Promise<Buffer>} A transparent PNG.
 */
function draw(svg, natural, width) {
  return sharp(Buffer.from(svg), { density: (72 * width) / natural })
    .resize({ width })
    .png()
    .toBuffer();
}

/**
 * A plain square or rectangle of one color with a drawing in its center.
 * @param {string} name File name inside `docs/brand/social/`.
 * @param {number} width Width in pixels.
 * @param {number} height Height in pixels.
 * @param {string} background Color of the canvas.
 * @param {Buffer} art The drawing, as a PNG.
 * @returns {Promise<void>} Resolves when the file is written.
 */
async function flat(name, width, height, background, art) {
  await sharp({ create: { width, height, channels: 3, background } })
    .composite([{ input: art, gravity: "center" }])
    .png({ compressionLevel: 9 })
    .toFile(join(out, name));
  console.log(`${name} ${width}x${height}`);
}

/**
 * A profile picture: the logo symbol on cream, with room for the round crop.
 * @param {string} name File name.
 * @param {number} size Width and height in pixels.
 * @returns {Promise<void>} Resolves when the file is written.
 */
async function profile(name, size) {
  const symbol = readFileSync(join(brand, "logo-symbol.svg"), "utf8");
  const art = await draw(symbol, 64, Math.round(size * 0.84));
  await flat(name, size, size, tokens["--color-bg"], art);
}

/**
 * A cover: the hero photo darkened, with the cream logo in the center. The networks crop the
 * sides on phones, so the logo stays well inside the middle.
 * @param {string} name File name.
 * @param {number} width Width in pixels.
 * @param {number} height Height in pixels.
 * @param {number} logoWidth Width of the logo in pixels.
 * @returns {Promise<void>} Resolves when the file is written.
 */
async function cover(name, width, height, logoWidth) {
  const logo = readFileSync(join(brand, "logo-horizontal-light.svg"), "utf8");
  const natural = Number(logo.match(/ width="(\d+)"/)?.[1]);
  const veil = await sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { ...rgb(tokens["--color-ink"]), alpha: shade },
    },
  })
    .png()
    .toBuffer();
  await sharp(join(root, "src/assets/images/ai/hero.webp"))
    .resize(width, height, { fit: "cover", position: "center" })
    .composite([
      { input: veil },
      { input: await draw(logo, natural, logoWidth), gravity: "center" },
    ])
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(join(out, name));
  console.log(`${name} ${width}x${height}`);
}

/**
 * An Instagram highlight cover: a cream icon on walnut, small enough for the round crop.
 * @param {string} name File name.
 * @param {string} icon Lucide icon name.
 * @returns {Promise<void>} Resolves when the file is written.
 */
async function highlight(name, icon) {
  const svg = readFileSync(
    join(root, "node_modules/lucide-static/icons", `${icon}.svg`),
    "utf8",
  ).replaceAll("currentColor", tokens["--color-bg"]);
  const art = await draw(svg, 24, 440);
  await flat(name, 1080, 1920, tokens["--color-primary"], art);
}

/**
 * Splits a `#rrggbb` color into its channels.
 * @param {string} hex Color written as `#rrggbb`.
 * @returns {{ r: number, g: number, b: number }} Channels from 0 to 255.
 */
function rgb(hex) {
  const [r, g, b] = [1, 3, 5].map((start) =>
    parseInt(hex.slice(start, start + 2), 16),
  );
  return { r, g, b };
}

mkdirSync(out, { recursive: true });
await profile("perfil-1080.png", 1080);
await profile("google-logo-720.png", 720);
await cover("facebook-portada-1640x624.jpg", 1640, 624, 760);
// Narrower than the height, so the logo survives even a square crop.
await cover("google-portada-1024x576.jpg", 1024, 576, 520);
// The services use the same icons as the site (src/data/services.js).
await highlight("destacada-muebles-a-medida.png", "ruler");
await highlight("destacada-restauracion.png", "history");
await highlight("destacada-reparacion.png", "wrench");
await highlight("destacada-instalacion.png", "drill");
await highlight("destacada-contacto.png", "message-circle");
