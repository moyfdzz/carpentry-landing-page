// Serves the built site (dist/client) with gzip, for Lighthouse CI (lighthouserc.json): the
// scores should be measured on compressed files, as visitors get them. Addresses work as in
// production (/contacto is contacto.html). It does not apply _headers or _redirects; the e2e
// tests check those on `astro preview`. It listens on this computer only.
import { existsSync, realpathSync } from "node:fs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { gzip } from "node:zlib";

const compress = promisify(gzip);

// The address lighthouserc.json measures.
const HOST = "127.0.0.1";
const PORT = 4322;

/** @type {Record<string, string>} */
const TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

// Images and fonts are already compressed.
const COMPRESSIBLE = new Set([
  ".css",
  ".html",
  ".js",
  ".json",
  ".svg",
  ".txt",
  ".webmanifest",
  ".xml",
]);

/**
 * Reads the file an address points to: the file itself, the page of a folder or of a clean
 * address. Nothing outside the root is ever read.
 * @param {string} root Absolute path of the folder to serve.
 * @param {string} pathname Path of the request, still URL encoded.
 * @returns {Promise<{ file: string, body: Buffer } | null>} The file, or null if there is none.
 */
async function findFile(root, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const target = resolve(root, `.${decoded}`);
  const candidates = decoded.endsWith("/")
    ? [resolve(target, "index.html")]
    : [target, `${target}.html`];

  for (const file of candidates) {
    if (!file.startsWith(root + sep)) continue;
    try {
      return { file, body: await readFile(file) };
    } catch {
      // Not a file: try the next candidate.
    }
  }
  return null;
}

/**
 * Creates the static server, without starting it.
 * @param {string} directory Folder to serve.
 * @returns {import("node:http").Server} The server.
 */
export function createStaticServer(directory) {
  const root = resolve(directory);

  return createServer(async (request, response) => {
    // Not `new URL`: it reads an address that starts with // as a host name.
    const [pathname] = (request.url ?? "/").split("?");
    const found = await findFile(root, pathname);

    if (!found) {
      response.writeHead(404, { "Content-Type": TYPES[".txt"] });
      response.end("Not found");
      return;
    }

    const extension = extname(found.file);
    /** @type {Record<string, string>} */
    const headers = {
      "Content-Type": TYPES[extension] ?? "application/octet-stream",
    };
    // As the Cloudflare adapter sets it: file names in _astro change with their content.
    if (pathname.startsWith("/_astro/")) {
      headers["Cache-Control"] = "public, max-age=31536000, immutable";
    }

    let { body } = found;
    if (COMPRESSIBLE.has(extension)) {
      headers.Vary = "Accept-Encoding";
      if (/\bgzip\b/.test(String(request.headers["accept-encoding"] ?? ""))) {
        headers["Content-Encoding"] = "gzip";
        body = await compress(body);
      }
    }

    headers["Content-Length"] = String(body.length);
    response.writeHead(200, headers);
    response.end(request.method === "HEAD" ? undefined : body);
  });
}

// Run directly, not imported by a test. Node gives import.meta.url the real path of this file,
// so the path in argv is resolved too: the folder may be reached through a link.
if (
  process.argv[1] &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const directory = fileURLToPath(new URL("../dist/client", import.meta.url));
  if (!existsSync(resolve(directory, "index.html"))) {
    console.error(`No build in ${directory}: run "npm run build" first.`);
    process.exit(1);
  }
  createStaticServer(directory).listen(PORT, HOST, () => {
    // lighthouserc.json waits for the word "Serving".
    console.log(`Serving ${directory} at http://${HOST}:${PORT}`);
  });
}
