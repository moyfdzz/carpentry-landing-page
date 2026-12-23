import { describe, expect, it } from "vitest";
import { site } from "@config/site.js";
import { es } from "@copy/es.js";
import { services } from "@data/services.js";
import {
  absoluteUrl,
  buildBreadcrumbs,
  buildBusiness,
  buildFaqPage,
  buildService,
  publicPath,
  schemaDay,
  toSafeJson,
} from "./seo.js";

describe("buildService", () => {
  const [service] = services;
  const data = buildService({ site, service, path: "/servicios/uno" });

  it("describes the service at the address of its page", () => {
    expect(data["@type"]).toBe("Service");
    expect(data.name).toBe(service.name);
    expect(data.description).toBe(service.description);
    expect(data.url).toBe(absoluteUrl("/servicios/uno", site.url));
    expect(data["@id"]).toBe(`${data.url}#service`);
  });

  it("names the same business as the home page as its provider", () => {
    const business = buildBusiness({
      site,
      services,
      description: es.seo.business,
      catalogName: es.seo.catalogName,
      image: "/og-image.jpg",
    });
    expect(data.provider).toMatchObject({
      "@id": business["@id"],
      "@type": business["@type"],
      name: site.name,
      telephone: site.phone,
      address: business.address,
    });
    expect(data.areaServed).toEqual(business.areaServed);
  });
});

describe("schemaDay", () => {
  it("names every day of the week the schema.org way", () => {
    expect(schemaDay("miércoles")).toBe("Wednesday");
    expect(schemaDay("domingo")).toBe("Sunday");
  });

  it("stops the build on a day it does not know, instead of writing null", () => {
    expect(() => schemaDay("miercoles")).toThrow(/miercoles/);
    expect(() => schemaDay("Sábado")).toThrow();
  });
});

describe("addresses", () => {
  it("builds full addresses from a path", () => {
    expect(absoluteUrl("/contacto", "https://example.com")).toBe(
      "https://example.com/contacto",
    );
    expect(absoluteUrl("/", "https://example.com")).toBe(
      "https://example.com/",
    );
  });

  it("gives the public path of a built page", () => {
    expect(publicPath("/")).toBe("/");
    expect(publicPath("/index.html")).toBe("/");
    expect(publicPath("/contacto.html")).toBe("/contacto");
    expect(publicPath("/contacto/")).toBe("/contacto");
    expect(publicPath("/contacto")).toBe("/contacto");
  });
});

describe("toSafeJson", () => {
  it("never writes a < that could close the script tag, and parses back the same", () => {
    const data = { text: "</script><script>alert(1)</script>" };
    const json = toSafeJson(data);
    expect(json).not.toContain("<");
    expect(JSON.parse(json)).toEqual(data);
  });
});

describe("structured data of the business", () => {
  const business = buildBusiness({
    site,
    services,
    description: es.seo.business,
    catalogName: es.seo.catalogName,
    image: "/og-image.jpg",
  });

  it("describes the workshop from the site config", () => {
    expect(business).toMatchObject({
      "@context": "https://schema.org",
      "@type": "HomeAndConstructionBusiness",
      name: site.name,
      url: `${site.url}/`,
      telephone: site.phone,
      foundingDate: String(site.foundedYear),
      image: `${site.url}/og-image.jpg`,
      address: {
        addressLocality: site.city,
        addressRegion: site.region,
        addressCountry: "MX",
      },
    });
    const shown = site.socials.filter((social) => !social.hidden);
    expect(business.sameAs).toEqual(shown.map((social) => social.url));
    for (const social of site.socials.filter((item) => item.hidden)) {
      expect(business.sameAs).not.toContain(social.url);
    }
    expect(business.areaServed).toHaveLength(site.cities.length);
  });

  it("gives the attention days in schema.org names and the hours as they are", () => {
    expect(business.openingHoursSpecification).toEqual({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
      ],
      opens: site.hours.opens,
      closes: site.hours.closes,
    });
  });

  it("lists every service of the catalog in order", () => {
    const catalog =
      /** @type {{ itemListElement: { itemOffered: { name: string } }[] }} */ (
        business.hasOfferCatalog
      );
    expect(
      catalog.itemListElement.map((offer) => offer.itemOffered.name),
    ).toEqual(services.map((service) => service.name));
  });

  it("adds the email only when there is one", () => {
    expect(business.email).toBe(site.email);
    const without = buildBusiness({
      site: { ...site, email: null },
      services,
      description: "",
      catalogName: "",
      image: "/og-image.jpg",
    });
    expect(without).not.toHaveProperty("email");
  });
});

describe("structured data of the questions and the breadcrumbs", () => {
  it("turns every question of the FAQ into a Question with its answer", () => {
    const faq = buildFaqPage(es.faq.questions);
    const entities = /** @type {Record<string, unknown>[]} */ (faq.mainEntity);
    expect(faq["@type"]).toBe("FAQPage");
    expect(entities).toHaveLength(es.faq.questions.length);
    expect(entities[0]).toEqual({
      "@type": "Question",
      name: es.faq.questions[0].question,
      acceptedAnswer: { "@type": "Answer", text: es.faq.questions[0].answer },
    });
  });

  it("numbers the breadcrumbs from 1 with full addresses", () => {
    const crumbs = buildBreadcrumbs(
      [
        { name: "Inicio", path: "/" },
        { name: "Contacto", path: "/contacto" },
      ],
      "https://example.com",
    );
    expect(crumbs.itemListElement).toEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Inicio",
        item: "https://example.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Contacto",
        item: "https://example.com/contacto",
      },
    ]);
  });
});

describe("titles and descriptions", () => {
  it.each(Object.entries({ home: es.seo.home, contact: es.seo.contact }))(
    "%s fits in a search result and names the business",
    (_page, { title, description }) => {
      expect(title.length).toBeLessThanOrEqual(60);
      expect(title).toContain(site.name);
      expect(description.length).toBeGreaterThanOrEqual(70);
      expect(description.length).toBeLessThanOrEqual(160);
    },
  );
});
