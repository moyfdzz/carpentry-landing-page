// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createStaticServer } from "./serve-dist.mjs";

const folder = mkdtempSync(join(tmpdir(), "serve-dist-"));
const root = join(folder, "client");

/** @type {import("node:http").Server} */
let server;
let port = 0;

/**
 * Requests a path exactly as written: `fetch` would normalize dots and decompress the body.
 * @param {string} path Path of the request.
 * @param {{ method?: string, headers?: Record<string, string> }} [options] Method and headers.
 * @returns {Promise<{ status: number | undefined, headers: import("node:http").IncomingHttpHeaders, body: Buffer }>} The response.
 */
function get(path, { method = "GET", headers = {} } = {}) {
  return new Promise((done, fail) => {
    request({ host: "127.0.0.1", port, path, method, headers }, (response) => {
      /** @type {Buffer[]} */
      const chunks = [];
      response.on("data", (chunk) => chunks.push(chunk));
      response.on("end", () =>
        done({
          status: response.statusCode,
          headers: response.headers,
          body: Buffer.concat(chunks),
        }),
      );
    })
      .on("error", fail)
      .end();
  });
}

beforeAll(async () => {
  mkdirSync(join(root, "_astro"), { recursive: true });
  writeFileSync(join(root, "index.html"), "<h1>Inicio</h1>");
  writeFileSync(join(root, "contacto.html"), "<h1>Contacto</h1>");
  writeFileSync(join(root, "_astro", "app.js"), "console.log(1);");
  writeFileSync(join(root, "photo.webp"), "not really a photo");
  // Next to the served folder, so no request may reach it.
  writeFileSync(join(folder, "secret.txt"), "outside");

  server = createStaticServer(root);
  await new Promise((done) => server.listen(0, "127.0.0.1", () => done(null)));
  const address = server.address();
  port = typeof address === "object" && address ? address.port : 0;
});

afterAll(async () => {
  await new Promise((done) => server.close(done));
  rmSync(folder, { recursive: true, force: true });
});

describe("the static server of Lighthouse CI", () => {
  it.each([
    ["/", "<h1>Inicio</h1>"],
    ["/contacto", "<h1>Contacto</h1>"],
    ["/contacto.html", "<h1>Contacto</h1>"],
    ["/contacto?from=home", "<h1>Contacto</h1>"],
  ])("serves %s", async (path, html) => {
    const response = await get(path);
    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toBe("text/html; charset=utf-8");
    expect(response.body.toString()).toBe(html);
  });

  it("compresses text with gzip when the browser accepts it", async () => {
    const response = await get("/contacto", {
      headers: { "Accept-Encoding": "gzip, deflate, br" },
    });
    expect(response.headers["content-encoding"]).toBe("gzip");
    expect(response.headers.vary).toBe("Accept-Encoding");
    expect(response.headers["content-length"]).toBe(
      String(response.body.length),
    );
    expect(gunzipSync(response.body).toString()).toBe("<h1>Contacto</h1>");
  });

  it("sends text as it is when the browser does not accept gzip", async () => {
    const response = await get("/contacto");
    expect(response.headers["content-encoding"]).toBeUndefined();
  });

  it("does not compress images", async () => {
    const response = await get("/photo.webp", {
      headers: { "Accept-Encoding": "gzip" },
    });
    expect(response.headers["content-type"]).toBe("image/webp");
    expect(response.headers["content-encoding"]).toBeUndefined();
  });

  it("caches the hashed files of _astro for a year, and no page", async () => {
    const script = await get("/_astro/app.js");
    expect(script.headers["content-type"]).toBe(
      "text/javascript; charset=utf-8",
    );
    expect(script.headers["cache-control"]).toContain("immutable");
    expect((await get("/")).headers["cache-control"]).toBeUndefined();
  });

  it("answers a HEAD request with no body", async () => {
    const response = await get("/", { method: "HEAD" });
    expect(response.status).toBe(200);
    expect(response.body.length).toBe(0);
  });

  it.each([
    "/nothing",
    "/_astro",
    "/%E0%A4%A",
    "/../secret.txt",
    "/%2e%2e/secret.txt",
    "/..%2fsecret.txt",
    "/..%5csecret.txt",
    "//secret.txt",
  ])("answers 404 for %s", async (path) => {
    const response = await get(path);
    expect(response.status).toBe(404);
    expect(response.body.toString()).not.toContain("outside");
  });
});
