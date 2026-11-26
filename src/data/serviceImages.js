// The images of the services, for the cards and the service pages.

/** @type {Record<string, import("astro").ImageMetadata>} */
const images = import.meta.glob("../assets/images/ai/servicio-*.webp", {
  eager: true,
  import: "default",
});

/**
 * Gives the image of a service. The build fails if a service names an image that is not in the
 * folder.
 * @param {string} name File name in `src/assets/images/ai`, without the extension.
 * @returns {import("astro").ImageMetadata} The image, for `<Image>` of `astro:assets`.
 */
export function serviceImage(name) {
  const image = images[`../assets/images/ai/${name}.webp`];
  if (!image) throw new Error(`Missing service image: ${name}`);
  return image;
}
