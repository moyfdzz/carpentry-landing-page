// The service pages, written out here so a page that is renamed or lost fails the tests instead of
// dropping out of them.
export const servicePaths = [
  "/servicios/muebles-a-medida",
  "/servicios/mobiliario-para-oficina",
  "/servicios/mobiliario-para-hogar",
  "/servicios/restauracion-de-muebles",
  "/servicios/pintura-y-acabados",
  "/servicios/reparacion-de-muebles",
  "/servicios/instalacion-de-muebles",
];

// One of them, for the checks that are about the shared template and not about its texts. It is
// also the one Lighthouse measures (lighthouserc.json).
export const sampleServicePath = "/servicios/restauracion-de-muebles";
