import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { site } from "./site.js";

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

describe("site config", () => {
  it("has the facts the owner gave", () => {
    expect(site.name).toBe("Carpintería Lagos del Bosque");
    expect(site.foundedYear).toBe(1999);
    expect(site.hours).toMatchObject({ opens: "10:00", closes: "16:00" });
    expect(site.hours.days).toEqual([
      "lunes",
      "martes",
      "miércoles",
      "jueves",
      "viernes",
      "sábado",
    ]);
    expect(site.closedDays).toEqual(["domingo"]);
    expect(site.paymentMethods).toEqual(["efectivo", "transferencia"]);
    expect(site.cities).toEqual(
      expect.arrayContaining([
        "Monterrey",
        "San Pedro",
        "Guadalupe",
        "San Nicolás",
        "Santa Catarina",
        "García",
      ]),
    );
  });

  it("keeps the phone and WhatsApp numbers consistent", () => {
    expect(site.whatsapp).toMatch(/^\d{12}$/);
    expect(site.phone.replace(/\D/g, "")).toBe(site.whatsapp);
  });

  it("uses the custom domain for the address and the email", () => {
    expect(site.url).toBe("https://www.carpinterialagosdelbosque.com");
    const domain = new URL(site.url).hostname.replace(/^www\./, "");
    expect(site.email).toBe(`contacto@${domain}`);
    // Search Console verifies the domain through DNS, so no code goes in the pages.
    expect(site.googleSiteVerification).toBeNull();
  });

  it("names the person responsible for the data and dates the privacy notice", () => {
    expect(site.privacy.responsible).toBe("Adán Fernández Aguilar");
    // The owner the home page presents is, today, the same person.
    expect(site.owner).toBe(site.privacy.responsible);
    expect(site.privacy.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(Number.isNaN(Date.parse(site.privacy.updated))).toBe(false);
  });

  it("has every part of the address the privacy notice must state", () => {
    // The Lineamientos del Aviso de Privacidad ask for street, number, colonia, postal code,
    // city, municipio and state: a missing one fails here, before the notice is published.
    const address = site.privacy.address;
    expect(address, "the privacy notice needs the address").not.toBeNull();
    expect(address?.postalCode).toBe("64890");
    for (const value of Object.values(address ?? {})) {
      expect(value.trim()).not.toBe("");
    }
    expect(address?.postalCode).toMatch(/^\d{5}$/);
  });

  it("has absolute https addresses and no trailing slash on the site url", () => {
    expect(site.url).toMatch(/^https:\/\/[^/]+$/);
    for (const { url } of [...site.socials, ...site.featuredPosts]) {
      expect(url).toMatch(/^https:\/\//);
    }
  });

  it("closes after it opens, and does not list a closed day as open", () => {
    /**
     * Minutes since midnight of an `HH:MM` time.
     * @param {string} time Time such as "10:00".
     * @returns {number} Minutes since midnight.
     */
    const minutes = (time) => {
      expect(time).toMatch(/^\d{2}:\d{2}$/);
      const [hours, mins] = time.split(":").map(Number);
      return hours * 60 + mins;
    };
    expect(minutes(site.hours.opens)).toBeLessThan(minutes(site.hours.closes));
    for (const day of site.closedDays) {
      expect(site.hours.days).not.toContain(day);
    }
  });
});

describe("business facts live only in the config", () => {
  const facts = [
    site.name,
    site.phone,
    site.whatsapp,
    // The domain: in the address of the site and in the email.
    new URL(site.url).hostname.replace(/^www\./, ""),
    ...site.socials.map((social) => social.url),
    ...site.featuredPosts.map((post) => post.url),
    "carpinterialdb",
    site.privacy.responsible,
    site.owner,
  ];
  const files = listFiles(srcDir).filter(
    (file) =>
      [".astro", ".js", ".jsx", ".css"].includes(extname(file)) &&
      !/[\\/]config[\\/]site\.js$/.test(file) &&
      !/\.test\.jsx?$/.test(file),
  );

  it("finds the components and scripts to check", () => {
    expect(files.length).toBeGreaterThan(10);
  });

  it.each(files.map((file) => [relative(srcDir, file), file]))(
    "%s does not repeat a business fact",
    (_name, file) => {
      const text = readFileSync(file, "utf8");
      const repeated = facts.filter((fact) => text.includes(fact));
      expect(repeated, `${file} should read it from the site config`).toEqual(
        [],
      );
    },
  );
});
