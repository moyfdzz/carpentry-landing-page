import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { site } from "@config/site.js";
import {
  addressLine,
  emailUrl,
  es,
  hoursSentence,
  listJoin,
  longDate,
  phoneUrl,
  whatsappUrl,
} from "./es.js";

/**
 * Every string of a nested object of copy, with the path where it is.
 * @param {unknown} value The copy, or a part of it.
 * @param {string} [path] Path of `value` inside the copy.
 * @returns {[string, string][]} Pairs of path and text.
 */
function strings(value, path = "es") {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => strings(item, `${path}[${index}]`));
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) =>
      strings(item, `${path}.${key}`),
    );
  }
  return [];
}

describe("listJoin", () => {
  it("joins words the Spanish way", () => {
    expect(listJoin([])).toBe("");
    expect(listJoin(["efectivo"])).toBe("efectivo");
    expect(listJoin(["efectivo", "transferencia"])).toBe(
      "efectivo y transferencia",
    );
    expect(listJoin(["a", "b", "c"])).toBe("a, b y c");
  });
});

describe("copy built from the site config", () => {
  it("says the attention hours and the closed day", () => {
    expect(hoursSentence()).toBe(
      "De lunes a sábado, de 10:00 a 16:00. Domingo cerrado.",
    );
  });

  it("lists days that are not in a row and agrees with several closed days", () => {
    const hours = { opens: "09:00", closes: "13:00" };
    expect(
      hoursSentence({ ...hours, days: ["lunes", "miércoles", "viernes"] }, [
        "sábado",
        "domingo",
      ]),
    ).toBe(
      "Lunes, miércoles y viernes, de 09:00 a 13:00. Sábado y domingo cerrados.",
    );
    expect(hoursSentence({ ...hours, days: ["sábado"] }, [])).toBe(
      "Sábado, de 09:00 a 13:00.",
    );
    expect(hoursSentence({ ...hours, days: [] }, [])).toBe("");
  });

  it("answers the service area, hours and payment questions from the config", () => {
    const answer = (/** @type {string} */ start) =>
      es.faq.questions.find((item) => item.question.startsWith(start))
        ?.answer ?? "";
    for (const city of site.cities) {
      expect(answer("¿En qué zonas")).toContain(city);
    }
    expect(answer("¿En qué zonas")).toContain(site.farAwayNote);
    expect(answer("¿Cuál es su horario")).toContain(hoursSentence());
    for (const method of site.paymentMethods) {
      expect(answer("¿Qué formas de pago")).toContain(method);
    }
  });

  it("never gives a number for the deposit or the warranty", () => {
    for (const word of ["anticipo", "garantía"]) {
      const answer = es.faq.questions.find((item) =>
        item.question.includes(word),
      )?.answer;
      expect(answer, word).toBeDefined();
      expect(answer, word).not.toMatch(/\d/);
    }
  });

  it("tells how a job goes without a price, a date or an amount", () => {
    const steps = es.process.steps;
    expect(steps).toHaveLength(5);
    const text = steps.map((step) => `${step.title} ${step.text}`).join(" ");
    // The owner's facts (2026-12-22): the visit is free, the deposit is agreed before starting.
    expect(text).toContain("La visita es gratis");
    expect(text).toContain("anticipo lo acordamos contigo antes de empezar");
    expect(text).not.toMatch(/\d/);
  });

  it("says the same in the questions as in the steps", () => {
    const answer = (/** @type {string} */ word) =>
      es.faq.questions.find((item) => item.question.includes(word))?.answer ??
      "";
    expect(answer("visita para medir")).toContain("sin costo");
    expect(answer("anticipo")).toContain("antes de empezar");
    // Customers do not visit the workshop, so no text may invite them.
    expect(answer("visitar el taller")).toMatch(/^No /);
    expect(JSON.stringify(es)).not.toMatch(/vis[ií]tanos|ven al taller/i);
  });

  it("builds the WhatsApp and phone links from the same number", () => {
    expect(whatsappUrl()).toBe(`https://wa.me/${site.whatsapp}`);
    expect(phoneUrl()).toBe(`tel:+${site.whatsapp}`);
  });

  it("starts a WhatsApp chat with an encoded message", () => {
    const url = new URL(whatsappUrl("Hola, ¿cotizan clósets & cocinas?"));
    expect(url.origin + url.pathname).toBe(`https://wa.me/${site.whatsapp}`);
    expect(url.searchParams.get("text")).toBe(
      "Hola, ¿cotizan clósets & cocinas?",
    );
    expect(whatsappUrl("")).toBe(`https://wa.me/${site.whatsapp}`);
  });

  it("names the service in each card's WhatsApp message and link", () => {
    expect(es.services.whatsappMessage("Pintura y acabados")).toBe(
      "Hola, me interesa cotizar un trabajo de pintura y acabados.",
    );
    // The accessible name keeps the visible text, so voice control finds it.
    expect(es.services.whatsappLabel("Pintura y acabados")).toContain(
      es.services.whatsappCta,
    );
  });

  it("links the email only when there is one", () => {
    expect(emailUrl(null)).toBeNull();
    expect(emailUrl("hola@example.com")).toBe("mailto:hola@example.com");
    expect(emailUrl()).toBe(site.email ? `mailto:${site.email}` : null);
  });

  it("writes the address with every part, once the city when it is the municipio", () => {
    const address = {
      street: "Avenida Uno",
      number: "100",
      neighborhood: "Centro",
      postalCode: "64000",
      city: "Monterrey",
      municipality: "Monterrey",
      state: "Nuevo León",
    };
    expect(addressLine(address)).toBe(
      "Avenida Uno 100, col. Centro, C. P. 64000, Monterrey, Nuevo León, México",
    );
    expect(
      addressLine({ ...address, city: "Cumbres", municipality: "Monterrey" }),
    ).toContain("C. P. 64000, Cumbres, Monterrey, Nuevo León");
    expect(addressLine(null)).toBe("");
  });

  it("writes a date the Spanish way, without moving it a day", () => {
    expect(longDate("2026-11-25")).toBe("25 de noviembre de 2026");
    expect(longDate("2027-01-01")).toBe("1 de enero de 2027");
  });

  it("gives the privacy notice every element the law asks for", () => {
    const text = JSON.stringify(es.privacy);
    // LFPDPPP, article 15: identity and address, data, purposes, how to limit them, ARCO rights,
    // and how changes are announced; and the authority to go to.
    expect(text).toContain(site.privacy.responsible);
    expect(text).toContain(site.name);
    if (site.privacy.address) expect(text).toContain(addressLine());
    for (const words of [
      "Qué datos personales",
      "sensibles",
      "Para qué usamos",
      "limitar el uso",
      "derechos ARCO",
      "revocar tu consentimiento",
      "Cambios a este aviso",
      "Cookies",
      "Secretaría Anticorrupción y Buen Gobierno",
      // Visit statistics (ADR-005): the tool, how it works, why, and how to refuse it.
      "Cloudflare Web Analytics",
      "web beacon",
      "finalidad secundaria",
      "Puedes impedir esta medición",
    ]) {
      expect(text).toContain(words);
    }
    // The old promise of no analytics must not come back while the tool is on.
    expect(text).not.toContain("no usa cookies, web beacons");
    // Every provider that receives the data is named, and the periods are in working days.
    for (const provider of ["Web3Forms", "hCaptcha", "Cloudflare", "Resend"]) {
      expect(text).toContain(provider);
    }
    expect(text).not.toMatch(/\d+ días(?! hábiles)/);
    // The absolute statements the audit flagged must not come back.
    expect(text).not.toContain("sin usarlos para fines propios");
    expect(text).not.toContain("solo el responsable tiene acceso");
    // Next to the form: the short notice (the business, the purposes) and a link; the name of
    // the person and the address stay on the full notice.
    const form = es.contact.form;
    expect(form.privacyShort).toContain(`${site.name} es responsable`);
    expect(form.privacyShort).toContain("responder tu mensaje");
    const line = `${form.privacyShort} ${form.privacyNote} ${form.privacyLink}`;
    expect(line).toMatch(/Al enviar, aceptas nuestro aviso de privacidad$/);
    expect(line).not.toContain(site.privacy.responsible);
    expect(line).not.toContain(site.privacy.address?.street ?? "\u0000");
  });

  it("puts the experience in the hero and the first reason", () => {
    expect(es.hero.subtitle(25)).toContain("Más de 25 años");
    expect(es.about.experienceTitle(25)).toBe("25+ años de oficio");
  });

  it("presents a family business by its city, names nobody and says the year once", () => {
    expect(es.about.intro).toContain(`negocio familiar de ${site.city}`);
    expect(es.about.intro).not.toContain(site.privacy.responsible);
    expect(es.about.intro).not.toContain(String(site.foundedYear));
    expect(es.about.experienceText).toContain(String(site.foundedYear));
    expect(es.about.experienceText).not.toContain(site.city);
  });
});

describe("components take their text from the copy", () => {
  const dir = join(process.cwd(), "src", "components");
  const files = readdirSync(dir).filter((file) => file.endsWith(".astro"));

  it("finds the components to check", () => {
    expect(files.length).toBeGreaterThan(8);
  });

  /**
   * Drops every part of a source file that starts with `open` and ends with `close`. This reads
   * our own components in a test; it is not an HTML sanitizer.
   * @param {string} text Source to cut.
   * @param {string} open Start of a part to drop.
   * @param {string} close End of a part to drop.
   * @returns {string} The source without those parts.
   */
  function cut(text, open, close) {
    let rest = text;
    let start = rest.indexOf(open);
    while (start !== -1) {
      const end = rest.indexOf(close, start + open.length);
      rest =
        end === -1
          ? rest.slice(0, start)
          : rest.slice(0, start) + rest.slice(end + close.length);
      start = rest.indexOf(open);
    }
    return rest;
  }

  it.each(files)("%s has no text written in its markup", (file) => {
    const source = readFileSync(join(dir, file), "utf8");
    const template = [
      ["---", "---"],
      ["<!--", "-->"],
      ["<style", "</style>"],
      ["<script", "</script>"],
    ].reduce((text, [open, close]) => cut(text, open, close), source);
    const hasWords = (/** @type {string} */ text) => /\p{L}{2}/u.test(text);
    // Text between tags, once the {expressions} are gone.
    const texts = [
      ...template.replace(/\{[^{}]*\}/g, "").matchAll(/>([^<>]*)</g),
    ]
      .map((match) => match[1].replace(/&[a-z]+;/g, "").trim())
      // The head of an expression that renders markup, such as `{email && (`: the markup
      // inside it is still read as its own texts.
      .map((text) => text.replace(/^\{\s*!?[\w.]+\s*(?:&&|\?)\s*\($/, ""));
    // A string written as an expression child, such as {"Hola"}.
    const literals = [
      ...template.matchAll(/(?<!=)\{\s*(["'`])([^"'`]*)\1\s*\}/g),
    ].map((match) => match[2]);
    // Attributes that people read or hear.
    const attributes = [
      ...template.matchAll(/\b(?:alt|aria-label|title|placeholder)="([^"]*)"/g),
    ].map((match) => match[1]);
    expect([...texts, ...literals, ...attributes].filter(hasWords)).toEqual([]);
  });
});

describe("copy style", () => {
  // The texts that take a value are checked with a sample one.
  const texts = [
    ...strings(es),
    ["es.hero.subtitle(25)", es.hero.subtitle(25)],
    ["es.about.experienceTitle(25)", es.about.experienceTitle(25)],
    ["es.footer.socialLabel()", es.footer.socialLabel("Facebook")],
    ["es.privacy.updated()", es.privacy.updated("2026-11-25")],
    ["es.services.whatsappLabel()", es.services.whatsappLabel("Reparación")],
    ["es.seo.service.title()", es.seo.service.title("Reparación")],
    ["es.seo.service.description()", es.seo.service.description("Resumen.")],
    [
      "es.services.whatsappMessage()",
      es.services.whatsappMessage("Reparación"),
    ],
  ];

  it("finds the copy to check", () => {
    expect(texts.length).toBeGreaterThan(40);
  });

  it.each(texts)("%s is not written in capitals", (_path, text) => {
    const letters = text.replace(/[^\p{L}]/gu, "");
    if (letters.length > 3) expect(text).not.toBe(text.toUpperCase());
  });

  it.each(texts)("%s has no double spaces or loose ends", (_path, text) => {
    expect(text).not.toMatch(/ {2}/);
    expect(text).toBe(text.trim());
  });

  it("asks every question with both question marks", () => {
    for (const { question } of es.faq.questions) {
      expect(question).toMatch(/^¿.*\?$/);
    }
  });
});
