import { site } from "@config/site.js";

/**
 * Joins words the way Spanish lists them: "a", "a y b", "a, b y c".
 * @param {string[]} items Words to join.
 * @returns {string} The list as one phrase.
 */
export function listJoin(items) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} y ${items.at(-1)}`;
}

/**
 * Capitalizes the first letter of a sentence.
 * @param {string} text Text to change.
 * @returns {string} The text with a capital first letter.
 */
function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const week = [
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
  "domingo",
];

/**
 * The attention hours in one sentence, built from the site config so they are written once.
 * Consecutive days read as a range ("de lunes a sábado"); other days are listed one by one.
 * @param {import("@config/site.js").DayHours} [hours] Opening hours; the site's by default.
 * @param {string[]} [closedDays] Days with no attention; the site's by default.
 * @returns {string} For example "De lunes a sábado, de 10:00 a 15:00. Domingo cerrado."
 */
export function hoursSentence(
  hours = site.hours,
  closedDays = site.closedDays,
) {
  const { days, opens, closes } = hours;
  if (days.length === 0) return "";
  const first = week.indexOf(days[0]);
  const consecutive =
    days.length > 2 &&
    first >= 0 &&
    days.every((day, index) => week[first + index] === day);
  const span = consecutive
    ? `De ${days[0]} a ${days.at(-1)}`
    : capitalize(listJoin(days));
  const closed = closedDays.length
    ? ` ${capitalize(listJoin(closedDays))} ${closedDays.length > 1 ? "cerrados" : "cerrado"}.`
    : "";
  return `${span}, de ${opens} a ${closes}.${closed}`;
}

/**
 * Every visible text of the site in Spanish. Business facts (name, phone, hours, cities) stay in
 * `src/config/site.js`: the sentences that mention them are built from it here. A second language
 * would be a sibling file with the same shape.
 */
export const es = {
  nav: {
    home: "Inicio",
    about: "Nosotros",
    services: "Servicios",
    faq: "Preguntas",
    contact: "Contacto",
    cta: "Contáctanos",
  },

  hero: {
    eyebrow: `Carpintería en ${site.city}`,
    title: `Muebles de madera a medida, hechos a mano en ${site.city}`,
    /**
     * @param {number} years Years of experience to show.
     * @returns {string} The subtitle.
     */
    subtitle: (years) =>
      `Más de ${years} años diseñando, fabricando y restaurando muebles para hogares y negocios. Cotización gratuita y sin compromiso.`,
    primaryCta: "Cotizar mi proyecto",
    secondaryCta: "Ver servicios",
  },

  about: {
    title: "¿Por qué elegirnos?",
    imageAlt:
      "Taller de carpintería con roperos, cómodas y una mesa de trabajo de madera",
    /**
     * @param {number} years Years of experience to show.
     * @returns {string} Title of the first reason.
     */
    experienceTitle: (years) => `${years}+ años de oficio`,
    experienceText: `Trabajamos la madera desde ${site.foundedYear} en nuestro taller de ${site.city}.`,
    reasons: [
      {
        title: "Hecho a tu medida",
        text: "Cada pieza se diseña para tu espacio, tu uso y tu estilo.",
      },
      {
        title: "Materiales que duran",
        text: "Madera maciza, triplay y acabados elegidos para resistir el uso diario.",
      },
      {
        title: "Entrega e instalación",
        text: "Llevamos tu mueble y lo dejamos instalado en su lugar.",
      },
    ],
    // Kept until CLB-14 rebuilds the services catalog.
    servicesTitle: "Nuestros servicios",
    servicesCount: "10+",
    servicesText:
      "Desde muebles a medida hasta restauración, pintura y acabados: cada proyecto se adapta a lo que necesitas.",
    cta: "Platícanos tu proyecto",
  },

  services: {
    title: "Nuestros servicios",
    intro:
      "Desde un mueble a la medida hasta la restauración de una pieza familiar: esto es lo que hacemos.",
    items: [
      {
        name: "Muebles a medida",
        image: "personalized-furniture-image.jpg",
        alt: "Toma de medidas para un mueble a medida",
      },
      {
        name: "Mobiliario para oficina",
        image: "office-furniture.jpg",
        alt: "Mobiliario de madera en una oficina",
      },
      {
        name: "Mobiliario para hogar",
        image: "home-furniture.jpg",
        alt: "Mobiliario de madera para el hogar",
      },
      {
        name: "Muebles listos para venta",
        image: "furniture-fabric.jpg",
        alt: "Muebles de madera terminados",
      },
      {
        name: "Restauración de muebles",
        image: "furniture-restoration.jpg",
        alt: "Restauración de un mueble de madera",
      },
      {
        name: "Pintura y acabados",
        image: "painting-image.jpg",
        alt: "Brocha pintando madera",
      },
      {
        name: "Reparación de muebles",
        image: "furniture-repair.jpg",
        alt: "Reparación de un mueble de madera",
      },
      {
        name: "Instalación de muebles",
        image: "furniture-installation.jpg",
        alt: "Instalación de un mueble de madera",
      },
    ],
  },

  faq: {
    title: "Preguntas frecuentes",
    cta: "Solicita más información",
    questions: [
      {
        question: "¿Cuánto cuesta un mueble a medida?",
        answer:
          "Depende del tamaño, los materiales y el diseño. Contáctanos y te damos una cotización gratuita y sin compromiso.",
      },
      {
        question: "¿Cuánto tarda la fabricación de un mueble?",
        answer:
          "Depende de la complejidad del diseño, los materiales y la carga de trabajo del taller. Te damos un tiempo estimado al cotizar.",
      },
      {
        question: "¿En qué zonas trabajan?",
        answer: `Atendemos ${listJoin(site.cities)}. ${site.farAwayNote}`,
      },
      {
        question: "¿Cuál es su horario?",
        answer: `${hoursSentence()} ${site.hoursNote}`,
      },
      {
        question: "¿Venden muebles ya hechos?",
        answer:
          "Sí, además de fabricar a medida, tenemos muebles listos para venta. Puedes verlos en nuestro horario de atención.",
      },
      {
        question: "¿Ofrecen entrega e instalación?",
        answer:
          "Sí, llevamos tu mueble y lo dejamos instalado y bien colocado en su espacio.",
      },
      {
        question: "¿Pueden restaurar cualquier mueble?",
        answer:
          "Restauramos muebles de madera: reparamos daños, repintamos y damos acabados a tu gusto.",
      },
      {
        question: "¿Qué materiales usan?",
        answer:
          "Madera maciza, triplay y otros materiales de calidad, según tu proyecto y tu presupuesto.",
      },
      {
        question: "¿Qué formas de pago aceptan?",
        answer: `Aceptamos ${listJoin(site.paymentMethods)}.`,
      },
      {
        question: "¿Cómo manejan el anticipo y la garantía?",
        answer:
          "Dependen de cada trabajo. Los acordamos contigo al cotizar, por mensaje o en persona.",
      },
    ],
  },

  callout: {
    title: "¿Tienes un proyecto en mente?",
    text: "Platícanos tu idea y te enviamos una cotización sin costo.",
    primaryCta: "Cotizar mi proyecto",
    whatsappCta: "Escríbenos por WhatsApp",
  },

  footer: {
    whatsapp: "WhatsApp",
    companyTitle: "Compañía",
    workTitle: "Nuestro trabajo",
    supportTitle: "Soporte",
    faq: "Preguntas frecuentes",
    socialTitle: "Redes sociales",
    /**
     * @param {string} network Name of the network.
     * @returns {string} Accessible name of the profile link.
     */
    socialLabel: (network) => `${network} de ${site.name}`,
    iconsCredit: "Íconos de Freepik – Flaticon",
  },

  contact: {
    title: "Platícanos tu proyecto",
    intro:
      "Cuéntanos qué tienes en mente y te respondemos con una cotización sin compromiso. Si prefieres,",
    whatsappLink: "escríbenos por WhatsApp.",
    name: "Nombre",
    email: "Correo electrónico",
    phone: "Teléfono (opcional)",
    message: "¿Qué tienes en mente?",
    method: "¿Cómo prefieres que te contactemos?",
    methods: {
      email: "Correo electrónico",
      whatsapp: "WhatsApp",
      phone: "Llamada",
    },
    submit: "Enviar",
    imageAlt: `Mueble de madera hecho a mano por ${site.name}`,
  },
};

/**
 * Link that opens a WhatsApp chat with the workshop.
 * @returns {string} The `wa.me` address.
 */
export function whatsappUrl() {
  return `https://wa.me/${site.whatsapp}`;
}

/**
 * `tel:` link of the workshop phone.
 * @returns {string} The phone number as a `tel:` address.
 */
export function phoneUrl() {
  return `tel:${site.phone.replace(/\s/g, "")}`;
}
