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
 * @returns {string} For example "De lunes a sábado, de 10:00 a 16:00. Domingo cerrado."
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
 * The address of the privacy notice in one line, with every part the law asks for.
 * @param {import("@config/site.js").PostalAddress | null} [address] The address; the one of the
 *   site config by default.
 * @returns {string} For example "Calle 1 100, col. Centro, C. P. 64000, Monterrey, Nuevo León,
 *   México", or an empty string while there is no address.
 */
export function addressLine(address = site.privacy.address) {
  if (!address) return "";
  const { street, number, neighborhood, postalCode, city, municipality } =
    address;
  const place = municipality === city ? city : `${city}, ${municipality}`;
  return `${street} ${number}, col. ${neighborhood}, C. P. ${postalCode}, ${place}, ${address.state}, ${site.country}`;
}

const months = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

/**
 * A `YYYY-MM-DD` date written the Spanish way. It reads the parts of the text, not a `Date`, so
 * the time zone of the build cannot move it a day.
 * @param {string} isoDate The date, such as "2026-11-25".
 * @returns {string} For example "25 de noviembre de 2026".
 */
export function longDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return `${day} de ${months[month - 1]} de ${year}`;
}

const responsible = site.privacy.responsible;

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
    privacy: {
      title: `Aviso de privacidad | ${site.name}`,
      description: `Cómo ${site.name} usa los datos personales que le compartes, con quién los comparte y cómo ejercer tus derechos ARCO.`,
    },
    // The 404 page is never indexed; its title is for the browser tab.
    notFound: {
      title: `Página no encontrada | ${site.name}`,
      description: `La dirección que abriste no existe en el sitio de ${site.name}. Vuelve al inicio, mira los servicios o escríbenos.`,
    },
    // The service pages: the title is the search it answers, without the name of the workshop,
    // which would not fit.
    service: {
      /**
       * @param {string} name Name of the service.
       * @returns {string} The title of its page.
       */
      title: (name) => `${name} en ${site.city}`,
      /**
       * @param {string} summary The service's one-sentence summary.
       * @returns {string} The description of its page.
       */
      description: (summary) =>
        `${summary} Cotización gratuita en ${site.area}.`,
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
    // The link of the phone menu: the address itself is too long for it (it is in the footer).
    email: "Enviar correo",
    // Read or shown to people who use a keyboard or a screen reader.
    skip: "Saltar al contenido",
    menu: "Menú",
    openMenu: "Abrir menú",
    closeMenu: "Cerrar menú",
  },

  // The floating WhatsApp button of every page.
  whatsappButton: {
    // Name of the page area that holds the button, for screen readers.
    region: "WhatsApp",
    label: "Escríbenos por WhatsApp",
    message: "Hola, vi su página y me gustaría cotizar un proyecto.",
  },

  images: {
    // Shown next to the images while they are not photos of the workshop's own work.
    // As captions, without a final period: one for a single image, one for a group.
    aiNote: "Imagen ilustrativa",
    aiNotePlural: "Imágenes ilustrativas",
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
    // What kind of business it is. A promise to customers: the owner chose this sentence, and
    // chose to name nobody in it (2026-12-24). The founding year is in the first reason only.
    intro: `Somos un negocio familiar de ${site.city} con muchos años de experiencia en muebles, cocinas, clósets y restauraciones.`,
    imageAlt:
      "Mesa de trabajo con flexómetro, lápiz, formones y cepillo sobre el dibujo de un mueble",
    /**
     * @param {number} years Years of experience to show.
     * @returns {string} Title of the first reason.
     */
    experienceTitle: (years) => `${years}+ años de oficio`,
    experienceText: `Trabajamos la madera desde ${site.foundedYear} en nuestro propio taller.`,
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
    // The texts of a service page that are not about one service.
    page: {
      allServices: "Ver todos los servicios",
      idealForTitle: "Ideal para",
      othersTitle: "Otros servicios",
    },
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

  // How a job goes, from the first message to the installation (owner, 2026-12-22). Every
  // sentence is a promise to the customer: the owner approves any change. No price, lead time,
  // deposit amount or warranty term is written here.
  process: {
    title: "Cómo trabajamos",
    steps: [
      {
        title: "Platicamos tu proyecto",
        text: "Escríbenos por WhatsApp o llámanos. Cuéntanos qué necesitas y, si puedes, mándanos fotos y medidas.",
      },
      {
        title: "Vamos a medir, sin costo",
        text: "Si hace falta, visitamos tu domicilio para medir y ver el espacio. La visita es gratis.",
      },
      {
        title: "Te cotizamos por escrito",
        text: "Te mandamos por mensaje el precio y el tiempo estimado. El anticipo lo acordamos contigo antes de empezar.",
      },
      {
        title: "Fabricamos tu mueble",
        text: "Lo hacemos por encargo en nuestro taller, a tu medida.",
      },
      {
        title: "Lo llevamos y lo instalamos",
        text: "Entregamos en tu domicilio y lo dejamos colocado en su lugar.",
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
        question: "¿Qué necesito mandar para cotizar?",
        answer:
          "Una foto del espacio o del mueble, las medidas aproximadas y tu colonia. Con eso te damos una primera idea.",
      },
      {
        question: "¿La visita para medir tiene costo?",
        answer:
          "No. Si tu proyecto lo necesita, vamos a tu domicilio a medir y ver el espacio sin costo.",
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
        question: "¿Puedo visitar el taller?",
        answer:
          "No recibimos visitas en el taller. Platicamos tu proyecto por mensaje o llamada y, si hace falta, vamos a tu domicilio.",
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
        question: "¿Piden anticipo?",
        answer:
          "Depende de cada trabajo. Lo acordamos contigo al cotizar, antes de empezar.",
      },
      {
        question: "¿Tienen garantía?",
        answer:
          "Somos un taller familiar y respondemos por nuestro trabajo. Si algo no quedó bien, escríbenos y lo revisamos.",
      },
    ],
  },

  callout: {
    title: "¿Tienes un proyecto en mente?",
    text: "Platícanos tu idea y te enviamos una cotización sin costo.",
    primaryCta: "Cotizar mi proyecto",
    whatsappCta: "Escríbenos por WhatsApp",
  },

  // The page of an address that does not exist (404).
  notFound: {
    title: "No encontramos esta página",
    text: "Puede que la dirección esté mal escrita o que la página ya no exista.",
    home: "Ir al inicio",
    services: "Ver servicios",
    contact: "Contacto",
  },

  footer: {
    whatsapp: "WhatsApp",
    companyTitle: "Compañía",
    workTitle: "Nuestro trabajo",
    supportTitle: "Soporte",
    faq: "Preguntas frecuentes",
    privacy: "Aviso de privacidad",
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
      // Shown when the visitor asks for WhatsApp or a call: the email is not needed then.
      emailOptional: "Correo electrónico (opcional)",
      phone: "Teléfono (opcional)",
      phoneRequired: "Teléfono",
      // Name of the list of countries next to the phone, for screen readers.
      phoneCountry: "País de tu teléfono",
      // One line of that list; the form fills in `{name}` and `{code}`.
      phoneCountryOption: "{name} (+{code})",
      phoneHint:
        "En México son 10 dígitos. Si tu número es de otro país, elígelo en la lista.",
      service: "¿Qué servicio te interesa? (opcional)",
      servicePlaceholder: "Todavía no lo sé",
      message: "¿Qué tienes en mente?",
      // The counter under the message. The form is a React island and gets plain strings, so
      // it fills in `{count}` and `{max}` itself. The last two are said to screen readers only.
      counter: "{count} de {max} caracteres",
      counterLeft: "Te quedan {count} caracteres.",
      counterOver: "Tu mensaje pasa de {max} caracteres.",
      method: "¿Cómo prefieres que te contactemos?",
      methods: {
        email: "Correo electrónico",
        whatsapp: "WhatsApp",
        phone: "Llamada",
      },
      // The short privacy notice above the send button: who answers for the data, what it is
      // used for and, after it, the link to the full notice. The owner chose to name the
      // business here, not the person (CLB-40). Sending the form with the notice at hand is
      // tacit consent, and there is no box to tick.
      privacyShort: `${site.name} es responsable de tus datos personales y los usa solo para responder tu mensaje, preparar tu cotización y acordar contigo la visita.`,
      privacyNote: "Al enviar, aceptas nuestro",
      privacyLink: "aviso de privacidad",
      privacyLinkNewTab: "(se abre en otra pestaña)",
      submit: "Enviar",
      sending: "Enviando…",
      errors: {
        nameRequired: "Escribe tu nombre.",
        nameTooLong: `Tu nombre puede tener hasta ${NAME_MAX_LENGTH} caracteres.`,
        emailRequired: "Escribe tu correo para poder responderte.",
        emailInvalid: "Revisa tu correo; debe verse como nombre@ejemplo.com.",
        phoneRequired: "Escribe tu teléfono para poder llamarte o escribirte.",
        phoneInvalid:
          "Revisa tu teléfono; en México debe tener 10 dígitos. Si es de otro país, elígelo en la lista.",
        messageRequired: "Cuéntanos qué tienes en mente.",
        messageTooLong: `Tu mensaje puede tener hasta ${MESSAGE_MAX_LENGTH} caracteres.`,
      },
      successTitle: "¡Mensaje enviado!",
      successMessage:
        "Gracias por escribirnos. Te respondemos pronto por el medio que elegiste.",
      close: "Cerrar",
      failure: "No pudimos enviar tu mensaje. Inténtalo de nuevo o",
      unavailable: "El formulario no está disponible por ahora; mientras,",
      // The send got no answer in time: the message may have arrived, so it does not ask to
      // send again.
      timeout:
        "El envío está tardando demasiado y no sabemos si tu mensaje llegó. Para no enviarlo dos veces,",
      noscript: "Para usar el formulario activa JavaScript, o",
      // The captcha above the send button (hCaptcha, CLB-49). The first one is shown when the
      // visitor sends without ticking its box; the second, followed by the WhatsApp link, when
      // the captcha cannot load or work (a blocker, no connection), since nothing is sent
      // without it.
      captchaRequired:
        "Antes de enviar, marca la casilla de verificación que está arriba del botón.",
      captchaFailure:
        "No pudimos cargar la verificación que protege el formulario del spam, y sin ella no podemos enviar tu mensaje. Revisa tu conexión o tu bloqueador de anuncios e inténtalo de nuevo, o",
      whatsappCta: "escríbenos por WhatsApp.",
      // What the WhatsApp chat starts with after a send that failed: one line per field the
      // visitor filled in, so nothing has to be typed again.
      whatsappDraft: {
        intro: "Hola, intenté escribirles desde el formulario del sitio.",
        name: "Nombre:",
        email: "Correo:",
        phone: "Teléfono:",
        method: "Prefiero que me contacten por:",
        service: "Servicio:",
        message: "Mensaje:",
      },
      subject: "Nuevo mensaje desde el sitio",
    },
    imageAlt: "Comedor soleado con una mesa de nogal y sillas de madera",
  },

  // The full privacy notice ("aviso de privacidad integral"), with every element of article 15 of
  // the LFPDPPP of 2025 and of the Lineamientos del Aviso de Privacidad. A change to what it says
  // also changes `site.privacy.updated`.
  privacy: {
    title: "Aviso de privacidad",
    /**
     * @param {string} isoDate Date of the last change, `YYYY-MM-DD`.
     * @returns {string} The line under the title.
     */
    updated: (isoDate) => `Última actualización: ${longDate(isoDate)}.`,
    intro: `En ${site.name} cuidamos tus datos personales. Este aviso de privacidad integral explica quién es responsable de ellos, cuáles usamos, para qué, con quién los compartimos y cómo puedes ejercer tus derechos, conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares, publicada en el Diario Oficial de la Federación el 20 de marzo de 2025.`,
    sections: [
      {
        title: "Quién es responsable de tus datos",
        body: [
          `${responsible}, quien opera el negocio ${site.name}, es el responsable del tratamiento de tus datos personales.`,
          `Su domicilio para oír y recibir notificaciones es ${addressLine()}.`,
          "El responsable atiende personalmente las solicitudes sobre tus datos personales, por los medios que aparecen en la sección «Cómo ejercer tus derechos o revocar tu consentimiento».",
        ],
      },
      {
        title: "Qué datos personales usamos",
        body: [
          "Para atenderte usamos solo los datos que tú nos das:",
          [
            "Si nos escribes por el formulario de este sitio: tu nombre, tu correo electrónico o tu teléfono (según cómo prefieras que te contactemos), el servicio que te interesa, tu mensaje y el medio de contacto que elegiste.",
            "Si nos escribes por correo, WhatsApp o en redes sociales, o si nos llamas: tu nombre, tu correo, tu número de teléfono o tu perfil, y lo que nos cuentes sobre tu proyecto.",
            "Si nos contratas: el domicilio donde haremos la visita, la medición, la entrega o la instalación, y las fotos o medidas de tu espacio o de tu mueble que decidas compartirnos.",
          ],
          "No pedimos datos personales sensibles, como los de salud, religión, origen étnico u opiniones políticas, ni datos financieros o patrimoniales. Por favor no los incluyas en tu mensaje.",
          "Cuando visitas el sitio, el servicio que lo aloja (Cloudflare) registra de forma automática datos técnicos de la conexión: la dirección IP, el navegador y la página que se pide. Los usa para mostrar las páginas y protegerlas de ataques; nosotros no los usamos para identificarte.",
          "Cuando empiezas a usar el formulario se carga hCaptcha, el servicio que comprueba que quien lo envía es una persona y no un programa automático. Para hacerlo, hCaptcha recoge de forma automática datos técnicos, como tu dirección IP, datos de tu navegador y de tu dispositivo, y cómo usas la casilla de verificación; nosotros no recibimos esos datos, solo el resultado de la comprobación.",
          "Además, para medir las visitas, Cloudflare Web Analytics recoge qué página ves y desde cuál llegaste, tu país, el tipo de dispositivo, el navegador y el sistema operativo, cómo se cargó la página y cuánto tardó, y cómo respondió mientras la usabas, incluidas las partes que tardaron o se movieron.",
        ],
      },
      {
        title: "Para qué usamos tus datos",
        body: [
          "Los datos que nos das los usamos solo para estas finalidades, todas necesarias para atenderte:",
          [
            "Responder tu mensaje y tus preguntas por el medio que elegiste.",
            "Preparar y enviarte una cotización.",
            "Acordar contigo visitas, mediciones, entregas e instalaciones.",
            "Si nos contratas, dar seguimiento al trabajo y atender cualquier aclaración sobre él.",
          ],
          "Además, usamos los datos de medición de visitas para una finalidad secundaria, que no es necesaria para atenderte: saber cuántas personas visitan el sitio, desde dónde llegan y cómo mejorar su funcionamiento. Puedes negarte desde ahora, como explica la sección «Cookies y tecnologías de rastreo»; negarte no cambia la atención que te damos.",
          "No tenemos otras finalidades secundarias: no te enviamos publicidad, no hacemos perfiles y no vendemos ni rentamos tus datos. Si algún día quisiéramos usarlos para algo distinto, antes te pediríamos tu consentimiento.",
        ],
      },
      {
        title: "Tu consentimiento",
        body: [
          "El formulario muestra un aviso corto, con un enlace a este aviso, junto al botón de enviar. Al enviarlo, o al contactarnos por otro medio, aceptas que usemos tus datos como dice este aviso: es un consentimiento tácito, válido mientras no nos digas lo contrario.",
          "La medición de visitas funciona al abrir cualquier página. Si no quieres que se haga, usa las opciones de la sección «Cookies y tecnologías de rastreo».",
          "Puedes revocar tu consentimiento en cualquier momento, sin efectos hacia atrás, con el mismo procedimiento de los derechos ARCO que se describe abajo. Ten en cuenta que, sin tus datos, quizá no podamos responderte o terminar un trabajo pendiente.",
        ],
      },
      {
        title: "Con quién compartimos tus datos",
        body: [
          "No vendemos, rentamos ni transferimos tus datos personales a terceros. Solo los entregaríamos sin tu consentimiento en los casos que permite el artículo 36 de la ley, como cuando una autoridad competente los pide con una orden fundada y motivada.",
          "Para funcionar usamos proveedores que tratan tus datos por nuestra cuenta, para darnos su servicio y conforme a sus propios términos y avisos de privacidad:",
          [
            "Web3Forms, que recibe el formulario y nos lo envía por correo electrónico.",
            "hCaptcha (de la empresa Intuition Machines, Inc.), que protege el formulario del spam comprobando que quien lo envía es una persona.",
            "Cloudflare, que aloja y protege este sitio, mide sus visitas y nos reenvía los correos que mandas a la dirección de nuestro dominio.",
            "Resend, que envía los correos con los que te respondemos desde la dirección de nuestro dominio.",
            "El servicio de correo electrónico donde recibimos tus mensajes.",
          ],
          "Algunos de estos proveedores guardan la información en servidores fuera de México.",
          "Si nos escribes por WhatsApp, Facebook o Instagram, esas plataformas también tratan tus datos según sus propios avisos de privacidad.",
        ],
      },
      {
        title: "Cuánto tiempo guardamos tus datos",
        body: [
          "Guardamos tus datos solo mientras los necesitemos para las finalidades de este aviso. Si nos contratas, los guardamos mientras dure el trabajo y, después, solo el tiempo que exijan las leyes, como las fiscales.",
          "Cuando ya no los necesitamos, los bloqueamos y luego los borramos. También puedes pedirnos que los borremos antes, con tu derecho de cancelación.",
        ],
      },
      {
        title: "Tus derechos ARCO",
        body: [
          "Tienes derecho a:",
          [
            "Acceso: saber qué datos tuyos tenemos y cómo los usamos.",
            "Rectificación: corregirlos si son inexactos, están incompletos o no están al día.",
            "Cancelación: pedir que los borremos de nuestros registros.",
            "Oposición: pedir que dejemos de usarlos por una causa legítima.",
          ],
          "Ejercerlos es gratuito. Solo podríamos cobrarte el costo de copias o envío si pides tus datos en papel o en otro medio físico.",
        ],
      },
      {
        title: "Cómo ejercer tus derechos o revocar tu consentimiento",
        body: [
          "Envíanos tu solicitud por cualquiera de estos medios:",
          { contacts: true },
          "Tu solicitud debe incluir:",
          [
            "Tu nombre y un medio para responderte: domicilio, correo electrónico, teléfono o WhatsApp.",
            "Una identificación oficial vigente que acredite tu identidad o, si alguien hace la solicitud por ti, la identificación de esa persona y el documento que acredite que te representa.",
            "Qué derecho quieres ejercer o qué nos pides, y a qué datos se refiere (para el derecho de acceso basta con pedirlos).",
            "Si pides una corrección, qué hay que corregir y el documento que la respalde.",
            "Cualquier otro dato que nos ayude a encontrar tu información.",
          ],
          "Te respondemos en un plazo máximo de 20 días hábiles, contados desde que recibimos tu solicitud, por el mismo medio por el que nos escribiste. Si procede, la hacemos efectiva dentro de los 15 días hábiles siguientes a nuestra respuesta. Si el caso lo justifica, podemos ampliar cada plazo una sola vez por un periodo igual, y te lo avisaremos.",
          "Si pides acceso, te entregamos tus datos en un documento electrónico o en copias simples, después de comprobar tu identidad.",
        ],
      },
      {
        title: "Cómo limitar el uso o la divulgación de tus datos",
        body: [
          "Además de tus derechos ARCO, puedes pedirnos en cualquier momento, por los mismos medios, que dejemos de contactarte. Te anotamos en nuestra lista interna y no volvemos a escribirte.",
          "Si no quieres recibir llamadas ni mensajes publicitarios de ninguna empresa, puedes inscribir tu número en el Registro Público para Evitar Publicidad (REPEP) de la Procuraduría Federal del Consumidor.",
        ],
      },
      {
        title: "Cookies y tecnologías de rastreo",
        body: [
          "Para medir las visitas, este sitio usa Cloudflare Web Analytics, una herramienta de analítica que funciona con un pequeño programa (web beacon) en cada página. Según Cloudflare, no usa cookies ni el almacenamiento de tu navegador para medir, y no sigue a las personas de un sitio a otro. Nosotros vemos cifras de conjunto, no quién eres.",
          "Puedes impedir esta medición con un bloqueador de anuncios o de rastreadores, o desactivando JavaScript en tu navegador. Sin JavaScript no funcionan el formulario de contacto ni el menú en el celular, pero sí los enlaces del final de cada página, y puedes escribirnos por WhatsApp o por correo, o llamarnos.",
          "El sitio no usa cookies de publicidad ni otras tecnologías para rastrearte. Si Cloudflare detecta tráfico sospechoso, puede guardar una cookie técnica, necesaria para proteger el sitio, que no sirve para rastrearte. Los enlaces a WhatsApp, Facebook e Instagram te llevan a esos sitios, que tienen sus propias políticas.",
          "En la página de contacto, la verificación de hCaptcha se carga solo cuando empiezas a usar el formulario. Para funcionar y detectar abusos, hCaptcha puede guardar cookies técnicas propias o usar el almacenamiento de tu navegador. Si prefieres no cargarla, no uses el formulario: escríbenos por WhatsApp o por correo, o llámanos.",
        ],
      },
      {
        title: "Cómo protegemos tus datos",
        body: [
          "El sitio y el formulario usan una conexión cifrada (HTTPS), y limitamos el acceso a los mensajes que recibimos a quienes los necesitan para atenderte.",
        ],
      },
      {
        title: "Menores de edad",
        body: [
          "Este sitio está dirigido a personas mayores de edad. Si tienes menos de 18 años, pide a tu madre, a tu padre o a quien sea tu tutor que nos contacte por ti.",
        ],
      },
      {
        title: "Cambios a este aviso",
        body: [
          "Si cambiamos este aviso, publicaremos la nueva versión en esta misma página, con su fecha de actualización. Si el cambio requiere de nuevo tu consentimiento, también te avisaremos por el medio por el que nos contactaste.",
        ],
      },
      {
        title: "Si crees que no respetamos tus derechos",
        body: [
          "Puedes presentar una solicitud de protección de derechos ante la Secretaría Anticorrupción y Buen Gobierno, la autoridad que vigila esta ley, dentro de los 15 días hábiles siguientes a que te demos nuestra respuesta, o desde que venza el plazo para responderte si no lo hicimos.",
        ],
      },
    ],
    contacts: {
      whatsapp: "WhatsApp:",
      newTab: "(se abre en otra pestaña)",
      phone: "Teléfono:",
      email: "Correo electrónico:",
      mail: `Por escrito, en el domicilio del responsable: ${addressLine()}.`,
    },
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
