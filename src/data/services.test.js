import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { es } from "@copy/es.js";
import { servicePath, services } from "./services.js";

describe("services catalog", () => {
  it("gives each service the address of its page", () => {
    expect(servicePath("pintura-y-acabados")).toBe(
      "/servicios/pintura-y-acabados",
    );
  });

  it.each(services)(
    "$id has a page title and description that search engines show whole",
    (service) => {
      expect(es.seo.service.title(service.name).length).toBeLessThanOrEqual(60);
      const { length } = es.seo.service.description(service.summary);
      expect(length).toBeGreaterThanOrEqual(70);
      expect(length).toBeLessThanOrEqual(160);
    },
  );

  it("has the seven services the owner confirmed, in order", () => {
    expect(services.map((service) => service.id)).toEqual([
      "custom",
      "office",
      "home",
      "restoration",
      "finishes",
      "repair",
      "installation",
    ]);
  });

  it.each(services)("$id has every field filled in", (service) => {
    for (const key of [
      "id",
      "slug",
      "icon",
      "image",
      "name",
      "alt",
      "summary",
      "description",
      "idealFor",
    ]) {
      const value = /** @type {Record<string, unknown>} */ (service)[key];
      expect(typeof value, key).toBe("string");
      expect(/** @type {string} */ (value).length, key).toBeGreaterThan(2);
    }
    expect(service.slug).toMatch(/^[a-z]+(-[a-z]+)*$/);
    expect(service.includes.length).toBeGreaterThanOrEqual(2);
    for (const item of service.includes) expect(item.length).toBeGreaterThan(2);
  });

  it("has unique ids, slugs and images", () => {
    for (const key of /** @type {const} */ (["id", "slug", "image"])) {
      const values = services.map((service) => service[key]);
      expect(new Set(values).size, key).toBe(values.length);
    }
  });

  it("has texts for every service and no texts without a service", () => {
    expect(Object.keys(es.services.items).sort()).toEqual(
      services.map((service) => service.id).sort(),
    );
  });

  it("keeps kitchens and closets inside a service, as the owner asked", () => {
    const custom = services.find((service) => service.id === "custom");
    expect(custom?.includes.join(" ")).toMatch(/cocinas/i);
    expect(custom?.includes.join(" ")).toMatch(/clósets/i);
  });

  it("does not claim ready-made furniture for sale", () => {
    const copy = readFileSync(join(process.cwd(), "src/copy/es.js"), "utf8");
    expect(copy).not.toMatch(/listos para venta/i);
  });
});
