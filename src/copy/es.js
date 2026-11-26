import { site } from "@config/site.js";
import {
  MESSAGE_MAX_LENGTH,
  NAME_MAX_LENGTH,
} from "@utils/contactValidation.js";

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
  // Titles and descriptions for search results and shared links: a title of at most 60 characters
  // and a description of at most 160, so search engines show them whole.
  seo: {
    home: {
      title: `${site.name} | Muebles a medida en ${site.city}`,
      description: `Muebles de madera a medida, restauración, reparación e instalación en ${site.area}. Cotización gratuita y sin compromiso.`,
    },
    contact: {
      title: `Contacto | ${site.name}`,
      description: `Platícanos tu proyecto de carpintería en ${site.city} y te enviamos una cotización sin costo, por correo, WhatsApp o llamada.`,
    },
    business: `Taller de carpintería en ${site.city} desde ${site.foundedYear}: muebles de madera a medida, restauración, pintura, reparación e instalación.`,
    catalogName: "Servicios de carpintería",
  },

  nav: {
    home: "Inicio",
    about: "Nosotros",
    services: "Servicios",
    faq: "Preguntas",
    contact: "Contacto",
    cta: "Contáctanos",
  },

  // The floating WhatsApp button of every page.
  whatsappButton: {
    label: "Escríbenos por WhatsApp",
    message: "Hola, vi su página y me gustaría cotizar un proyecto.",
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
    imageAlt:
      "Trabajo artesanal en madera de nogal dentro de un taller luminoso",
  },

  about: {
    title: "¿Por qué elegirnos?",
    imageAlt:
      "Mesa de trabajo con flexómetro, lápiz, formones y cepillo sobre el dibujo de un mueble",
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
    // The number shown under this title is the length of the services catalog.
    servicesTitle: "Nuestros servicios",
    servicesText:
      "Desde muebles a medida hasta restauración, pintura y acabados: cada proyecto se adapta a lo que necesitas.",
    cta: "Platícanos tu proyecto",
  },

  services: {
    title: "Nuestros servicios",
    intro:
      "Desde un mueble a la medida hasta la restauración de una pieza familiar: esto es lo que hacemos.",
    carouselLabel: "Catálogo de servicios",
    previous: "Servicio anterior",
    next: "Servicio siguiente",
    includesTitle: "Incluye",
    quoteCta: "Cotizar",
    /**
     * Accessible name of a card's quote link: it starts with the visible text and says which
     * service it is for, so seven "Cotizar" links can be told apart.
     * @param {string} name Name of the service.
     * @returns {string} The link name.
     */
    quoteLabel: (name) => `Cotizar ${name.toLowerCase()}`,
    whatsappCta: "Cotizar por WhatsApp",
    /**
     * Accessible name of a card's WhatsApp link: the visible text plus the service.
     * @param {string} name Name of the service.
     * @returns {string} The link name.
     */
    whatsappLabel: (name) => `Cotizar por WhatsApp: ${name.toLowerCase()}`,
    /**
     * Message the WhatsApp chat starts with, so the workshop knows which service it is about.
     * @param {string} name Name of the service.
     * @returns {string} The message.
     */
    whatsappMessage: (name) =>
      `Hola, me interesa cotizar un trabajo de ${name.toLowerCase()}.`,
    // One entry per service of src/data/services.js, by id.
    items: {
      custom: {
        name: "Muebles a medida",
        alt: "Carpintero tomando medidas de un hueco en la pared junto a un librero empotrado de madera",
        summary:
          "Fabricamos desde cero el mueble que necesitas, con tus medidas y el diseño que buscas.",
        description:
          "Partimos de tu idea, de un dibujo o de una foto. Tomamos medidas, te proponemos materiales y acabados, y fabricamos la pieza completa en nuestro taller.",
        includes: [
          "Cocinas y clósets",
          "Libreros, alacenas y muebles empotrados",
          "Mesas, camas y cómodas",
        ],
        idealFor:
          "Espacios con medidas especiales o ideas que no encuentras en una tienda.",
      },
      office: {
        name: "Mobiliario para oficina",
        alt: "Oficina con un escritorio de roble y libreros de madera a la medida",
        summary:
          "Escritorios, recepciones y libreros pensados para trabajar a gusto y dar buena imagen.",
        description:
          "Fabricamos mobiliario para oficinas, consultorios y negocios, adaptado al espacio y a la forma en que trabaja tu equipo.",
        includes: [
          "Escritorios y mesas de juntas",
          "Recepciones y mostradores",
          "Libreros, archiveros y repisas",
        ],
        idealFor:
          "Oficinas, consultorios y negocios que quieren muebles hechos para su espacio.",
      },
      home: {
        name: "Mobiliario para hogar",
        alt: "Sala con un centro de entretenimiento de nogal y libreros empotrados",
        summary:
          "Muebles para cada espacio de tu casa, hechos para durar y para tu forma de vivir.",
        description:
          "Fabricamos muebles para la sala, el comedor, las recámaras y la cocina, en la madera y el acabado que prefieras.",
        includes: [
          "Centros de entretenimiento y libreros",
          "Comedores, mesas de centro y bancas",
          "Cabeceras, burós y roperos",
        ],
        idealFor: "Quien quiere amueblar o renovar su casa con piezas únicas.",
      },
      restoration: {
        name: "Restauración de muebles",
        alt: "Cómoda antigua a medio restaurar: un lado desgastado y el otro renovado",
        summary:
          "Devolvemos la vida a muebles antiguos o de familia, cuidando su carácter original.",
        description:
          "Limpiamos, reparamos y renovamos el acabado de piezas antiguas o con valor sentimental, respetando su estilo.",
        includes: [
          "Limpieza y retiro del acabado viejo",
          "Reparación de piezas dañadas o flojas",
          "Nuevo acabado, fiel al original o a tu gusto",
        ],
        idealFor:
          "Muebles de familia, antigüedades y piezas que quieres conservar.",
      },
      finishes: {
        name: "Pintura y acabados",
        alt: "Brocha aplicando barniz transparente a una silla de madera",
        summary:
          "Barniz, laca, tinta o pintura para proteger tu mueble y darle el color que buscas.",
        description:
          "Aplicamos acabados que protegen la madera y resaltan su veta, o cambiamos por completo el color de un mueble.",
        includes: [
          "Barniz y laca",
          "Tintas y cambio de color",
          "Pintura de muebles",
        ],
        idealFor:
          "Muebles que se ven gastados o que quieres cambiar de estilo.",
      },
      repair: {
        name: "Reparación de muebles",
        alt: "Manos reparando la guía de un cajón de madera con un desarmador",
        summary:
          "Arreglamos cajones, bisagras, patas y uniones para que tu mueble vuelva a funcionar.",
        description:
          "Revisamos el mueble, te explicamos qué necesita y lo reparamos para que quede firme y funcione bien.",
        includes: [
          "Cajones, correderas y bisagras",
          "Patas, uniones y estructuras flojas",
          "Puertas y piezas rotas",
        ],
        idealFor: "Muebles que todavía sirven pero tienen algo roto o flojo.",
      },
      installation: {
        name: "Instalación de muebles",
        alt: "Carpintero nivelando un gabinete de madera en la pared",
        summary:
          "Llevamos tu mueble y lo dejamos instalado, nivelado y bien fijo en su lugar.",
        description:
          "Instalamos los muebles que fabricamos, como cocinas, clósets, repisas y muebles empotrados, cuidando tu espacio.",
        includes: [
          "Entrega en tu domicilio",
          "Nivelado y fijación a muros",
          "Ajuste final de puertas y cajones",
        ],
        idealFor: "Cocinas, clósets, repisas y muebles empotrados.",
      },
    },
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
          "No, todo lo fabricamos por encargo, a tu medida y con el diseño que necesitas.",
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
  },

  contact: {
    title: "Platícanos tu proyecto",
    intro:
      "Cuéntanos qué tienes en mente y te respondemos con una cotización sin compromiso. Si prefieres,",
    whatsappLink: "escríbenos por WhatsApp.",
    // Plain strings only: the form is a React island and gets this object as a prop.
    form: {
      name: "Nombre",
      email: "Correo electrónico",
      phone: "Teléfono (opcional)",
      phoneRequired: "Teléfono",
      phoneHint: "10 dígitos; puedes incluir +52.",
      service: "¿Qué servicio te interesa? (opcional)",
      servicePlaceholder: "Todavía no lo sé",
      message: "¿Qué tienes en mente?",
      method: "¿Cómo prefieres que te contactemos?",
      methods: {
        email: "Correo electrónico",
        whatsapp: "WhatsApp",
        phone: "Llamada",
      },
      privacyNote: "Solo usamos tus datos para responderte.",
      submit: "Enviar",
      sending: "Enviando…",
      errors: {
        nameRequired: "Escribe tu nombre.",
        nameTooLong: `Tu nombre puede tener hasta ${NAME_MAX_LENGTH} caracteres.`,
        emailRequired: "Escribe tu correo para poder responderte.",
        emailInvalid: "Revisa tu correo; debe verse como nombre@ejemplo.com.",
        phoneRequired: "Escribe tu teléfono para poder llamarte o escribirte.",
        phoneInvalid:
          "Revisa tu teléfono; debe tener 10 dígitos, con o sin +52.",
        messageTooLong: `Tu mensaje puede tener hasta ${MESSAGE_MAX_LENGTH} caracteres.`,
      },
      successTitle: "¡Mensaje enviado!",
      successMessage:
        "Gracias por escribirnos. Te respondemos pronto por el medio que elegiste.",
      close: "Cerrar",
      failure: "No pudimos enviar tu mensaje. Inténtalo de nuevo o",
      unavailable: "El formulario no está disponible por ahora; mientras,",
      noscript: "Para usar el formulario activa JavaScript, o",
      whatsappCta: "escríbenos por WhatsApp.",
      subject: "Nuevo mensaje desde el sitio",
    },
    imageAlt: "Comedor soleado con una mesa de nogal y sillas de madera",
  },
};

/**
 * Link that opens a WhatsApp chat with the workshop.
 * @param {string} [message] Text to write in the chat for the visitor, who can still edit it.
 * @returns {string} The `wa.me` address.
 */
export function whatsappUrl(message) {
  const url = `https://wa.me/${site.whatsapp}`;
  return message ? `${url}?text=${encodeURIComponent(message)}` : url;
}

/**
 * `mailto:` link of the workshop email.
 * @param {string | null} [email] Address to link to; the one of the site config by default.
 * @returns {string | null} The `mailto:` address, or null while there is no email, so the
 *   site hides the link.
 */
export function emailUrl(email = site.email) {
  return email ? `mailto:${email}` : null;
}

/**
 * `tel:` link of the workshop phone.
 * @returns {string} The phone number as a `tel:` address.
 */
export function phoneUrl() {
  return `tel:${site.phone.replace(/\s/g, "")}`;
}
