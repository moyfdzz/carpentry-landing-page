/**
 * Helpers for search engines and social sharing: addresses and structured data (schema.org).
 * The business facts come from the site config and the texts from the copy, never from here.
 * @module utils/seo
 */

/** Days of the week in Spanish, as in the site config, and their schema.org names. */
const schemaDays = {
  lunes: "Monday",
  martes: "Tuesday",
  miércoles: "Wednesday",
  jueves: "Thursday",
  viernes: "Friday",
  sábado: "Saturday",
  domingo: "Sunday",
};

/** Path of the image shown when a page is shared (1200 x 630), also the business image. */
export const shareImage = "/og-image.jpg";

/**
 * Gives the schema.org name of a day of the week written as in the site config. An unknown day
 * stops the build instead of leaving a gap in the structured data.
 * @param {string} day Day in Spanish and lower case, such as "miércoles".
 * @returns {string} The schema.org name, such as "Wednesday".
 */
export function schemaDay(day) {
  const name = schemaDays[/** @type {keyof typeof schemaDays} */ (day)];
  if (!name) throw new Error(`Unknown day in the site hours: "${day}"`);
  return name;
}

/**
 * Builds a full web address for a path of the site.
 * @param {string} path A path starting with `/`, for example `/contacto`.
 * @param {string} base The site address, for example `https://example.com`.
 * @returns {string} The full address.
 */
export function absoluteUrl(path, base) {
  return new URL(path, base).href;
}

/**
 * Gives the public address of a page from the path Astro reports: the build writes
 * `contacto.html`, which is served at `/contacto`, so the `.html` ending and a trailing slash are
 * dropped (the home page stays `/`).
 * @param {string} path A path starting with `/`, such as `/contacto.html`.
 * @returns {string} The public path.
 */
export function publicPath(path) {
  const clean = path.replace(/(?:\/index)?\.html$/, "").replace(/\/+$/, "");
  return clean || "/";
}

/**
 * Turns data into JSON that is safe inside a `<script>` tag: every `<` is written as `<`, so
 * no value can close the tag or open another one. Parsing the result gives back the same data.
 * @param {unknown} data The structured data to write.
 * @returns {string} JSON text without any `<` character.
 */
export function toSafeJson(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/**
 * The address of the workshop for structured data: the city only, since it has no shop front.
 * @param {import("@config/site.js").SiteConfig} site The site config.
 * @returns {Record<string, string>} The schema.org `PostalAddress`.
 */
function postalAddress(site) {
  return {
    "@type": "PostalAddress",
    addressLocality: site.city,
    addressRegion: site.region,
    addressCountry: site.countryCode,
  };
}

/**
 * @typedef {object} BusinessService
 * @property {string} name Name of the service.
 * @property {string} summary One sentence about it.
 */

/**
 * Builds the structured data that describes the workshop: a home and construction business that
 * serves an area (it has no shop front, so the address is the city only).
 * @param {object} options What to describe.
 * @param {import("@config/site.js").SiteConfig} options.site The site config.
 * @param {BusinessService[]} options.services The services, in the order the site shows them.
 * @param {string} options.description Short description of the business.
 * @param {string} options.catalogName Name of the services catalog.
 * @param {string} options.image Path of the share image.
 * @returns {Record<string, unknown>} The JSON-LD object.
 */
export function buildBusiness({
  site,
  services,
  description,
  catalogName,
  image,
}) {
  const home = absoluteUrl("/", site.url);
  return {
    "@context": "https://schema.org",
    "@type": "HomeAndConstructionBusiness",
    "@id": `${home}#business`,
    name: site.name,
    url: home,
    description,
    image: absoluteUrl(image, site.url),
    telephone: site.phone,
    ...(site.email ? { email: site.email } : {}),
    foundingDate: String(site.foundedYear),
    address: postalAddress(site),
    // Place, not City: the list mixes towns with parts of Monterrey (Cumbres).
    areaServed: site.cities.map((name) => ({ "@type": "Place", name })),
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: site.hours.days.map(schemaDay),
      opens: site.hours.opens,
      closes: site.hours.closes,
    },
    paymentAccepted: site.paymentMethods.join(", "),
    // Only the profiles the site shows: a hidden one has nothing to back the business yet.
    sameAs: site.socials
      .filter((social) => !social.hidden)
      .map((social) => social.url),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: catalogName,
      itemListElement: services.map((service) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: service.name,
          description: service.summary,
        },
      })),
    },
  };
}

/**
 * Builds the structured data of one service of the workshop, for its own page. The provider has the
 * same `@id` as the business of the home page, so search engines read them as one.
 * @param {object} options What to describe.
 * @param {import("@config/site.js").SiteConfig} options.site The site config.
 * @param {{ name: string, description: string }} options.service The service.
 * @param {string} options.path Path of the service page.
 * @returns {Record<string, unknown>} The JSON-LD object.
 */
export function buildService({ site, service, path }) {
  const home = absoluteUrl("/", site.url);
  const url = absoluteUrl(path, site.url);
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#service`,
    name: service.name,
    serviceType: service.name,
    description: service.description,
    url,
    provider: {
      "@type": "HomeAndConstructionBusiness",
      "@id": `${home}#business`,
      name: site.name,
      url: home,
      telephone: site.phone,
      // A page is read on its own, and a local business without an address is incomplete.
      address: postalAddress(site),
    },
    areaServed: site.cities.map((name) => ({ "@type": "Place", name })),
  };
}

/**
 * Builds the structured data of a list of questions and answers.
 * @param {{ question: string, answer: string }[]} questions The questions, with plain-text answers.
 * @returns {Record<string, unknown>} The JSON-LD object.
 */
export function buildFaqPage(questions) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
}

/**
 * Builds the structured data of the path from the home page to a page.
 * @param {{ name: string, path: string }[]} items Each step, from the home page to the page itself.
 * @param {string} base The site address.
 * @returns {Record<string, unknown>} The JSON-LD object.
 */
export function buildBreadcrumbs(items, base) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path, base),
    })),
  };
}
