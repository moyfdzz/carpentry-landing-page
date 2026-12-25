/**
 * @typedef {object} DayHours
 * @property {string[]} days Days of the week the hours apply to, in Spanish and lower case.
 * @property {string} opens Opening time, 24-hour `HH:MM`.
 * @property {string} closes Closing time, 24-hour `HH:MM`.
 */

/**
 * @typedef {object} Social
 * @property {string} label Name of the network, for link texts and `aria-label`s.
 * @property {string} url Address of the profile.
 * @property {"facebook" | "instagram"} icon Its logo in `simple-icons` (the Footer draws it).
 * @property {boolean} [hidden] True while the profile should not be shown (for example, it has
 *   no posts yet): the footer and the structured data leave it out.
 */

/**
 * @typedef {object} FeaturedPost
 * @property {string} label Text of the link.
 * @property {string} url Address of the post.
 */

/**
 * @typedef {object} PostalAddress
 * @property {string} street Street.
 * @property {string} number Outside number, and the inside one if there is one.
 * @property {string} neighborhood Colonia.
 * @property {string} postalCode Código postal, five digits.
 * @property {string} city City.
 * @property {string} municipality Municipio; left out of the text when it is the city.
 * @property {string} state Entidad federativa.
 */

/**
 * @typedef {object} PrivacyConfig
 * @property {string} responsible Full name of the person responsible for the personal data.
 * @property {PostalAddress | null} address Address where the responsible receives legal notices;
 *   a test fails if it is ever left out.
 * @property {string} updated Date of the last change to the privacy notice, `YYYY-MM-DD`.
 */

/**
 * @typedef {object} SiteConfig
 * @property {string} name Business name.
 * @property {string} shortName Short name, for the home-screen icon of a phone.
 * @property {string} url Public address of the site, without a trailing slash.
 * @property {string} phone Phone number as shown to visitors.
 * @property {string} whatsapp WhatsApp number in international format, digits only.
 * @property {string | null} email Contact email, or null to hide it.
 * @property {string} city City where the workshop is.
 * @property {string} region State.
 * @property {string} country Country.
 * @property {string} countryCode ISO 3166-1 code of the country, for structured data.
 * @property {string} area Service area in one sentence.
 * @property {string[]} cities Places served, nearest first.
 * @property {string} farAwayNote What to do when the project is outside the area.
 * @property {DayHours} hours Opening hours of the attention.
 * @property {string[]} closedDays Days with no attention.
 * @property {string} hoursNote What the attention hours are for.
 * @property {string[]} paymentMethods Accepted ways to pay, in Spanish and lower case.
 * @property {number} foundedYear Year the workshop started.
 * @property {string} owner Name of the owner of the business, as the site presents them.
 * @property {Social[]} socials Social network profiles.
 * @property {FeaturedPost[]} featuredPosts Posts that show the work.
 * @property {string | null} googleSiteVerification Search Console verification code, or null.
 * @property {PrivacyConfig} privacy Facts the privacy notice must state (LFPDPPP, article 15).
 */

/**
 * Every fact about the business lives here and nowhere else: pages and components read it, so a
 * change (a new number, a new year) is made once. `null` means "not decided yet": the site hides
 * what depends on it until it is filled in.
 * @type {SiteConfig}
 */
export const site = {
  name: "Carpintería Lagos del Bosque",
  // The label under the icon when the site is added to a phone's home screen.
  shortName: "Lagos del Bosque",
  // The main address, with www: the domain without it redirects here (docs/deploy.md).
  url: "https://www.carpinterialagosdelbosque.com",

  phone: "+52 81 8162 1059",
  whatsapp: "528181621059",
  // Cloudflare Email Routing forwards it to the owner's inbox: it only receives.
  email: "contacto@carpinterialagosdelbosque.com",

  city: "Monterrey",
  region: "Nuevo León",
  country: "México",
  countryCode: "MX",
  area: "Monterrey y municipios aledaños",
  cities: [
    "Monterrey",
    "San Pedro",
    "Guadalupe",
    "San Nicolás",
    "Cumbres",
    "Santa Catarina",
    "García",
  ],
  farAwayNote: "Si tu proyecto queda más lejos, lo platicamos por mensaje.",

  // Attention hours: to talk about a project by message or call, to quote it, and to arrange
  // a visit or an installation. Customers do not visit the workshop (owner, 2026-12-22), and
  // it is not the workshop's working schedule.
  hours: {
    days: ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
    opens: "10:00",
    closes: "16:00",
  },
  closedDays: ["domingo"],
  hoursNote:
    "Horario de atención para platicar tu proyecto por mensaje o llamada, cotizar y coordinar la visita o la instalación.",

  paymentMethods: ["efectivo", "transferencia"],

  foundedYear: 1999,
  // The owner, who attends customers in person; he is not the carpenter (owner, 2026-12-24).
  // Shown by name only: no photo and no other personal data.
  owner: "Adán Fernández Aguilar",

  socials: [
    {
      label: "Facebook",
      url: "https://www.facebook.com/profile.php?id=61571669231540",
      icon: "facebook",
    },
    {
      label: "Instagram",
      url: "https://www.instagram.com/carpinterialdb/",
      icon: "instagram",
      // The profile has no posts yet (owner, 2026-12-22): remove this line when it does.
      hidden: true,
    },
  ],
  featuredPosts: [
    {
      label: "Pintura y Acabados",
      url: "https://www.facebook.com/share/p/1Ap7uWaYVv/",
    },
    {
      label: "Diseños Personalizados",
      url: "https://www.facebook.com/share/p/19bKsxZjxq/",
    },
    {
      label: "Creación e Instalación de Muebles",
      url: "https://www.facebook.com/share/p/1CpVT6pewt/",
    },
  ],

  googleSiteVerification: null,

  // The privacy notice must name the person responsible for the data and a full address
  // (street, number, colonia, postal code, city, municipio and state) where they receive notices.
  privacy: {
    responsible: "Adán Fernández Aguilar",
    address: {
      street: "Lago de Chapala",
      number: "6740",
      neighborhood: "Lagos del Bosque",
      postalCode: "64890",
      city: "Monterrey",
      municipality: "Monterrey",
      state: "Nuevo León",
    },
    updated: "2026-11-26",
  },
};
