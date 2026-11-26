import { es } from "@copy/es.js";

/**
 * A service of the workshop: its structure lives here, its texts in the copy file.
 * @typedef {object} Service
 * @property {string} id Key of its texts in `es.services.items`.
 * @property {string} slug URL-safe name, for links and the address of its page.
 * @property {string} icon Lucide icon name (drawn from CLB-13).
 * @property {string} image File name in `src/assets/images/ai`, without the extension.
 * @property {string} name Name shown on the card.
 * @property {string} alt Text alternative of the image.
 * @property {string} summary One sentence for the card.
 * @property {string} description A longer text for the service page.
 * @property {string[]} includes What the service covers.
 * @property {string} idealFor Who it is for.
 */

/** @typedef {keyof typeof es.services.items} ServiceId */

/** @type {{ id: ServiceId, slug: string, icon: string, image: string }[]} */
const catalog = [
  {
    id: "custom",
    slug: "muebles-a-medida",
    icon: "ruler",
    image: "servicio-muebles-a-medida",
  },
  {
    id: "office",
    slug: "mobiliario-para-oficina",
    icon: "briefcase",
    image: "servicio-oficina",
  },
  {
    id: "home",
    slug: "mobiliario-para-hogar",
    icon: "sofa",
    image: "servicio-hogar",
  },
  {
    id: "restoration",
    slug: "restauracion-de-muebles",
    icon: "history",
    image: "servicio-restauracion",
  },
  {
    id: "finishes",
    slug: "pintura-y-acabados",
    icon: "paintbrush",
    image: "servicio-pintura",
  },
  {
    id: "repair",
    slug: "reparacion-de-muebles",
    icon: "wrench",
    image: "servicio-reparacion",
  },
  {
    id: "installation",
    slug: "instalacion-de-muebles",
    icon: "drill",
    image: "servicio-instalacion",
  },
];

/**
 * Address of the page of a service.
 * @param {string} slug The service's slug.
 * @returns {string} The path, such as `/servicios/restauracion-de-muebles`.
 */
export function servicePath(slug) {
  return `/servicios/${slug}`;
}

/**
 * The services in the order the site shows them, with their texts.
 * @type {Service[]}
 */
export const services = catalog.map((entry) => ({
  ...entry,
  ...es.services.items[entry.id],
}));
