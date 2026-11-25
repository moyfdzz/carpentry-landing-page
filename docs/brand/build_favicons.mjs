// Builds the favicon, the phone home-screen icons and the web manifest icons from the logo
// symbol (CLB-13). Run it again after build_logo.py changes the symbol:
//
//   node docs/brand/build_favicons.mjs
//
// It uses sharp (a dev dependency).
import { copyFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import sharp from "sharp";
import { readColorTokens } from "../../src/utils/contrast.js";

const root = process.cwd();
const symbol = join(root, "src/assets/brand/logo-symbol.svg");
const out = join(root, "public");
const tokens = readColorTokens(
  readFileSync(join(root, "src/styles/tokens.css"), "utf8"),
);
const svg = readFileSync(symbol);

/**
 * Draws the symbol as a square PNG.
 * @param {string} name File name inside `public/`.
 * @param {number} size Width and height in pixels.
 * @param {{ background?: string, padding?: number }} [options] A solid background color and
 *   the space around the symbol, for icons the system does not let be transparent.
 * @returns {Promise<void>} Resolves when the file is written.
 */
async function png(name, size, { background, padding = 0 } = {}) {
  const inner = size - 2 * padding;
  // Rendered at the final size from the vector, so every size is sharp.
  const art = await sharp(svg, { density: (72 * inner) / 64 })
    .resize(inner, inner)
    .png()
    .toBuffer();
  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: background ?? { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: art, top: padding, left: padding }])
    .png({ compressionLevel: 9 })
    .toFile(join(out, name));
  console.log(`${name} ${size}x${size}`);
}

copyFileSync(symbol, join(out, "favicon.svg"));
console.log("favicon.svg");
await png("favicon-32.png", 32);
// iOS fills a transparent icon with black and rounds the corners itself: a cream square.
await png("apple-touch-icon.png", 180, {
  background: tokens["--color-bg"],
  padding: 18,
});
await png("icon-192.png", 192);
await png("icon-512.png", 512);
