# Guía de imágenes con IA

Cómo se crean, revisan y registran las imágenes del sitio de Carpintería Lagos del Bosque. Las imágenes se generan con **Gemini**, siguiendo siempre el mismo estilo, para que la página se vea como una sola.

Esta guía es para el dueño del negocio. Los pasos técnicos (convertir, subir y conectar las imágenes al sitio) los hace Claude en el ticket CLB-12.

## Reglas de oro

1. **Estilo único.** Todas las imágenes usan la misma plantilla de prompt (más abajo). No se mezcla con fotos de internet.
2. **Sin texto, logos ni marcas de agua** dentro de la imagen. La IA deforma las letras; el texto se agrega después, en el sitio.
3. **Sin caras reconocibles.** Las personas salen de espaldas, de lado o solo con las manos.
4. **Sin verde ni colores fuertes.** El sitio usa un solo tono (café nogal) con crema y beige. La madera, las paredes cremas y la luz cálida ya dan el color; no pidas plantas, paredes verdes ni acentos de color.
5. **Imágenes ilustrativas, no "nuestro trabajo".** Una imagen de IA muestra cómo podría verse un mueble, no un mueble que hicieron ustedes. Nunca se escribe en el texto o en el `alt` que es un trabajo realizado. Los trabajos reales van con fotos reales (ticket CLB-20, galería "Trabajos reales").
6. **Cada imagen se revisa a mano** con la lista de revisión de esta guía antes de usarse.

## Plantilla de prompt

Se copia tal cual en Gemini y se cambia solo la parte `[DESCRIPCIÓN]`. La proporción **no se escribe en el prompt**: se elige en el selector de proporción de Gemini (ver la tabla "Qué proporción elegir en Gemini"). Los prompts van en inglés porque Gemini los entiende mejor.

```
Photorealistic editorial photograph of [DESCRIPCIÓN], warm natural window light,
walnut and oak wood tones with cream walls, warm neutral palette, shallow depth of
field, clean uncluttered composition, high detail on wood grain, no text, no logos,
no watermarks, no visible faces, no green tones.
```

Ejemplo de uso: para `hero.webp` la `[DESCRIPCIÓN]` es "a bright carpentry workshop with a handcrafted solid walnut sideboard in the foreground, hand tools neatly on a workbench, sawdust in the light" y en Gemini se elige la proporción 16:9.

## Cómo generar una imagen (paso a paso)

1. Abre Gemini (gemini.google.com) con tu cuenta y pide una imagen ("Crear imágenes").
2. Elige la proporción en el selector de Gemini (**Aspect ratio**) según la tabla "Qué proporción elegir en Gemini" y pega el prompt completo de la plantilla con la descripción de la imagen.
3. Si la imagen no sale exactamente como necesitas, no pasa nada: después se recorta. Deja espacio libre alrededor del mueble.
4. Genera varias opciones (3 o 4) y elige la mejor con la lista de revisión.
5. Descarga la imagen y guárdala con **el nombre exacto** de la tabla, por ejemplo `servicio-oficina.png`, en la carpeta `Documentos\imagenes-carpinteria`.
6. Anota la imagen en la tabla de licencias (sección final) o avísale a Claude para que la anote.
7. Cuando tengas todas (o un grupo), avísame con "ya generé las imágenes" y Claude las optimiza y las conecta al sitio en CLB-12.

## Tabla de archivos y prompts

Los archivos finales se guardan en `src/assets/images/ai/` y se usan con `astro:assets`. Cada imagen final pesa **menos de 200 KB** en WebP.

| Archivo                          | Dónde se usa                     | Proporción | Tamaño final | Reemplaza                          |
| -------------------------------- | -------------------------------- | ---------- | ------------ | ---------------------------------- |
| `hero.webp`                      | Inicio, escritorio               | 16:9       | 1920×1080    | (nueva)                            |
| `hero-mobile.webp`               | Inicio, celular                  | 4:5        | 1080×1350    | (nueva)                            |
| `about.webp`                     | Sección "¿Por qué elegirnos?"    | 4:5        | 960×1200     | `why-choose-us-image.webp`         |
| `servicio-muebles-a-medida.webp` | Tarjeta de servicio              | 4:3        | 960×720      | `personalized-furniture-image.jpg` |
| `servicio-oficina.webp`          | Tarjeta de servicio              | 4:3        | 960×720      | `office-furniture.jpg`             |
| `servicio-hogar.webp`            | Tarjeta de servicio              | 4:3        | 960×720      | `home-furniture.jpg`               |
| `servicio-restauracion.webp`     | Tarjeta de servicio              | 4:3        | 960×720      | `furniture-restoration.jpg`        |
| `servicio-pintura.webp`          | Tarjeta de servicio              | 4:3        | 960×720      | `painting-image.jpg`               |
| `servicio-reparacion.webp`       | Tarjeta de servicio              | 4:3        | 960×720      | `furniture-repair.jpg`             |
| `servicio-instalacion.webp`      | Tarjeta de servicio              | 4:3        | 960×720      | `furniture-installation.jpg`       |
| `contacto.webp`                  | Página de contacto               | 4:5        | 960×1200     | `contact-page-image.webp`          |
| `og-image.jpg`                   | Vista previa al compartir enlace | 1.91:1     | 1200×630     | (nueva)                            |

### Qué proporción elegir en Gemini

Gemini ofrece solo cinco proporciones: 1:1, 9:16, 3:4, 4:3 y 16:9. Para las que el sitio necesita, elige la más cercana y después se recorta (lo hace Claude en CLB-12):

| Proporción final | Elige en Gemini | Después                                                         |
| ---------------- | --------------- | --------------------------------------------------------------- |
| 16:9             | 16:9            | Nada (el `og-image.jpg` se recorta a 1200×630)                  |
| 4:3              | 4:3             | Nada                                                            |
| 4:5              | 3:4             | Se recorta un poco arriba y abajo hasta 4:5 (por eso deja aire) |
| 1.91:1           | 16:9            | Se recorta arriba y abajo hasta 1200×630                        |

### Valores de `[DESCRIPCIÓN]` para cada imagen

Estos son los textos que se ponen en la plantilla.

**`hero.webp`** (16:9)

```
a bright carpentry workshop with a handcrafted solid walnut sideboard in the
foreground, hand tools neatly on a workbench, sawdust in the light
```

**`hero-mobile.webp`** (final 4:5; en Gemini elige 3:4)

```
close-up of a carpenter's hands sanding the edge of a walnut tabletop, workshop
softly blurred behind
```

**`about.webp`** (final 4:5; en Gemini elige 3:4)

```
a carpenter's workbench with a tape measure, pencil, chisels and a hand plane over
a sketch of a cabinet design
```

**`servicio-muebles-a-medida.webp`** (4:3)

```
a carpenter measuring a wall niche with a tape measure next to a partially built
custom bookshelf
```

**`servicio-oficina.webp`** (4:3)

```
a modern office with a custom oak reception desk and built-in shelving, daylight
```

**`servicio-hogar.webp`** (4:3)

```
a cozy Mexican living room with a custom walnut entertainment center and built-in
bookshelves
```

**`servicio-restauracion.webp`** (4:3)

```
an antique wooden dresser half restored, one side old and worn, the other side
refinished and glowing
```

**`servicio-pintura.webp`** (4:3)

```
a brush applying clear varnish to a wooden chair, visible satin sheen, protective
sheet underneath
```

**`servicio-reparacion.webp`** (4:3)

```
hands fixing a wooden drawer runner with a screwdriver, open drawer and tools nearby
```

**`servicio-instalacion.webp`** (4:3)

```
a carpenter installing and leveling a wall-mounted wooden kitchen cabinet with a
spirit level
```

**`contacto.webp`** (final 4:5; en Gemini elige 3:4)

```
a finished handcrafted dining table with chairs in a warm, sunlit dining room
```

**`og-image.jpg`** (final 1.91:1; en Gemini elige 16:9)

```
a wide shot of the carpentry workshop with a finished walnut sideboard, with
generous empty space on the left third
```

El `og-image.jpg` se puede generar aparte (así se hizo) o recortar del `hero.webp` (16:9), siempre a 1200×630 y dejando espacio a la izquierda. Si algún día se le agrega el nombre del negocio, se hace en una herramienta de diseño, nunca dentro de Gemini; la versión actual no lleva texto.

Las imágenes del `hero` y del `og-image` dependen de que el diseño del inicio las use (CLB-10 y CLB-12 deciden dónde van); si el inicio no lleva imagen grande, solo se generan las demás.

## Lista de revisión de cada imagen

Antes de aceptar una imagen, revisa cada punto. Si falla alguno, genera otra opción.

- [ ] **Manos y dedos:** cinco dedos por mano, bien articulados, sin manos de más.
- [ ] **Herramientas:** parecen reales (serrucho con dientes, cepillo con su cuchilla, flexómetro con números legibles o sin números, nunca inventados).
- [ ] **Veta de la madera:** continua y creíble, sin patrones que se repiten o se cortan.
- [ ] **Muebles posibles:** las patas, cajones y bisagras tienen sentido; no hay muebles que no se puedan construir.
- [ ] **Sin texto ni logos**, ni siquiera borrosos, en paredes, herramientas o cajas.
- [ ] **Sin caras reconocibles.**
- [ ] **Sin verde ni colores fuertes** (plantas, paredes de color). Solo madera, crema y tonos cálidos.
- [ ] **Sin detalles raros** (objetos fundidos, sombras imposibles, reflejos que no cuadran).
- [ ] **Se ve bien recortada** en la proporción que necesita y en celular.
- [ ] **No promete algo que no ofrecen** (por ejemplo, un mueble de un material que no trabajan).

## Después de elegir la imagen

Esto lo hace Claude en CLB-12, y queda aquí como regla:

1. **Recorte** a la proporción de la tabla y **exportación a WebP, calidad 80**, con menos de **200 KB** por archivo (JPG calidad 80 para `og-image.jpg`). Se puede hacer con Squoosh (squoosh.app), que trabaja en el navegador sin subir la imagen a ningún servidor.
2. **Texto alternativo (`alt`) en español**, descriptivo y distinto en cada imagen (ver la tabla abajo). Describe lo que se ve, no dice "imagen de" ni promete un trabajo real.
3. En el sitio se usan con `<Image>` de `astro:assets`, con varios anchos (`widths`) y `sizes`; el hero lleva `<picture>` con la versión de escritorio y la de celular, y se carga primero (`eager`, `fetchpriority="high"`), igual que la imagen de cada página de servicio. Las demás se cargan al acercarse (`lazy`).
4. Se borran las imágenes anteriores (`public/assets/images/*.jpg`). Peso total de las imágenes del inicio: **menos de 1 MB**.

### Texto alternativo final

Los textos viven en `src/copy/es.js`; esta tabla los repite para revisarlos junto a la imagen. El hero usa un solo `alt` para sus dos versiones (escritorio y celular), así que describe lo que tienen en común.

| Archivo                          | `alt` final                                                                               |
| -------------------------------- | ----------------------------------------------------------------------------------------- |
| `hero.webp`                      | Trabajo artesanal en madera de nogal dentro de un taller luminoso                         |
| `hero-mobile.webp`               | (el mismo del `hero.webp`)                                                                |
| `about.webp`                     | Mesa de trabajo con flexómetro, lápiz, formones y cepillo sobre el dibujo de un mueble    |
| `servicio-muebles-a-medida.webp` | Carpintero tomando medidas de un hueco en la pared junto a un librero empotrado de madera |
| `servicio-oficina.webp`          | Oficina con un escritorio de roble y libreros de madera a la medida                       |
| `servicio-hogar.webp`            | Sala con un centro de entretenimiento de nogal y libreros empotrados                      |
| `servicio-restauracion.webp`     | Cómoda antigua a medio restaurar: un lado desgastado y el otro renovado                   |
| `servicio-pintura.webp`          | Brocha aplicando barniz transparente a una silla de madera                                |
| `servicio-reparacion.webp`       | Manos reparando la guía de un cajón de madera con un desarmador                           |
| `servicio-instalacion.webp`      | Carpintero nivelando un gabinete de madera en la pared                                    |
| `contacto.webp`                  | Comedor soleado con una mesa de nogal y sillas de madera                                  |

Si una imagen se cambia, su `alt` se ajusta a lo que realmente se ve en la nueva.

## Aviso en el sitio

Mientras el sitio use imágenes hechas con IA, cada página que las muestra lleva una nota visible: «Imagen ilustrativa» bajo una sola imagen e «Imágenes ilustrativas» bajo un grupo, como las tarjetas de servicios (decisión del dueño, 2026-12-22; el dueño prefirió no mencionar la inteligencia artificial en la nota). La nota es el componente `ImageNote` y su texto está en `src/copy/es.js` (`es.images.aiNote` y `aiNotePlural`). Hoy aparece en el inicio (bajo la foto principal, bajo la foto de «¿Por qué elegirnos?» y bajo las tarjetas de servicios), bajo la foto de cada página de servicio y bajo la foto de la página de contacto. Donde la foto solo se ve en pantallas anchas, la nota se oculta junto con ella (`wideOnly`).

- Si se agrega una página o sección con una imagen de IA, lleva la nota.
- Cuando una foto real del taller sustituya a una imagen, se quita la nota de ese lugar. Si en la misma página quedan imágenes de IA, la nota se queda junto a ellas.

## Tabla de licencias y origen

Cada imagen se anota aquí en cuanto se genera. Sirve para saber de dónde salió y con qué cuenta, por si algún día hay que justificarlo o cambiarla.

Antes de generar la primera imagen, revisa las condiciones de uso de tu plan de Gemini sobre uso comercial de las imágenes creadas, y anota abajo el plan y la fecha en que lo revisaste. Esta guía no sustituye esas condiciones.

**Plan de Gemini usado:** _(pendiente: anotar el plan y la fecha de revisión de sus condiciones)_

| Archivo                          | Herramienta | Plan | Fecha      | ¿Revisada con la lista? |
| -------------------------------- | ----------- | ---- | ---------- | ----------------------- |
| `hero.webp`                      | Gemini      |      | 2026-11-23 | Sí                      |
| `hero-mobile.webp`               | Gemini      |      | 2026-11-23 | Sí                      |
| `about.webp`                     | Gemini      |      | 2026-11-23 | Sí                      |
| `servicio-muebles-a-medida.webp` | Gemini      |      | 2026-11-23 | Sí                      |
| `servicio-oficina.webp`          | Gemini      |      | 2026-11-23 | Sí                      |
| `servicio-hogar.webp`            | Gemini      |      | 2026-11-23 | Sí                      |
| `servicio-restauracion.webp`     | Gemini      |      | 2026-11-23 | Sí                      |
| `servicio-pintura.webp`          | Gemini      |      | 2026-11-24 | Sí                      |
| `servicio-reparacion.webp`       | Gemini      |      | 2026-11-24 | Sí                      |
| `servicio-instalacion.webp`      | Gemini      |      | 2026-11-24 | Sí                      |
| `contacto.webp`                  | Gemini      |      | 2026-11-24 | Sí                      |
| `og-image.jpg`                   | Gemini      |      | 2026-11-24 | Sí                      |

El `og-image.jpg` se generó aparte (no se recortó del hero) y se recortó a 1200×630 sin texto; la etiqueta `og:image` la agrega CLB-18.

## Si algo sale mal

- **Manos o herramientas deformes:** pide la misma imagen con "close-up" o cambia la escena para que las manos salgan menos. O elige otra opción de las que generó Gemini.
- **Sale texto o un logo:** repite agregando "absolutely no letters, numbers or signs anywhere in the image".
- **Sale verde o muy colorida:** repite agregando "strictly warm brown, beige and cream color palette".
- **No respeta la proporción:** genera la imagen y recórtala después; deja espacio alrededor del mueble para poder recortar.
- **Una imagen nunca sale bien:** se usa una foto real del taller en su lugar, o se deja la imagen actual hasta tener una buena.
