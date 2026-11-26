# Guía de marca

El logo de Carpintería Lagos del Bosque y cómo usarlo. Esta guía es para el dueño del negocio y para quien haga material con el logo (letreros, tarjetas, redes sociales, impresión).

## El logo

Un pino escalonado, como hecho a cortes de formón, que se refleja en tres líneas de agua, dentro de un círculo café nogal. El pino es el bosque, el agua es el lago, y los cortes rectos son el trabajo de taller. Se eligió el 24 de noviembre de 2026 entre cinco rondas de propuestas (ticket CLB-27).

El nombre acompaña al símbolo en dos líneas: "_Carpintería_" chico y en cursiva arriba, y "**Lagos del Bosque**" grande abajo, ambos en la letra Fraunces. En los archivos, el nombre ya está convertido a trazos, así que se ve igual en cualquier programa aunque no tenga Fraunces instalada.

## Archivos

Todos están en `src/assets/brand/`, en SVG (vector: se ve nítido a cualquier tamaño).

| Archivo                         | Qué es                                   | Cuándo usarlo                                         |
| ------------------------------- | ---------------------------------------- | ----------------------------------------------------- |
| `logo-horizontal.svg`           | Símbolo y nombre, a color                | Sobre fondos claros: el sitio, documentos, tarjetas   |
| `logo-horizontal-light.svg`     | Símbolo y nombre en crema                | Sobre fondos oscuros: el pie del sitio, fotos oscuras |
| `logo-horizontal-mono-dark.svg` | Símbolo y nombre en un solo color oscuro | Impresión a una tinta, sellos, grabado                |
| `logo-symbol.svg`               | Solo el símbolo, a color                 | Favicon, ícono del celular (redes: ver abajo)         |
| `logo-symbol-mono-dark.svg`     | Solo el símbolo, un color oscuro         | Grabado o quemado en madera, sellos, a una tinta      |
| `logo-symbol-mono-light.svg`    | Solo el símbolo, en crema                | Sobre fotos o fondos oscuros                          |

En las versiones de un color, el pino y el agua están recortados del círculo: se ve el fondo a través de ellos.

## Colores

| Nombre | Hex       | Uso en el logo                                         |
| ------ | --------- | ------------------------------------------------------ |
| Nogal  | `#5B4230` | El círculo del símbolo                                 |
| Tinta  | `#2B2118` | El nombre sobre fondo claro; las versiones de un color |
| Crema  | `#F7F3EC` | El pino y el agua; todo el logo sobre fondo oscuro     |

Son los mismos colores del sitio (`src/styles/tokens.css`).

## Tamaño mínimo y espacio

- **Símbolo:** 16 px en pantalla, 8 mm impreso. Abajo de eso el agua se vuelve una mancha.
- **Horizontal:** 120 px de ancho en pantalla, 30 mm impreso. Más chico, el nombre ya no se lee: usa solo el símbolo.
- **Espacio libre:** deja alrededor del logo al menos la mitad del ancho del círculo, sin texto ni otros elementos.

## Lo que no se hace

- No cambiar los colores (salvo las versiones de un color de esta guía), ni poner degradados o sombras.
- No estirar, girar ni inclinar el logo.
- No escribir el nombre con otra letra ni reacomodarlo en una sola línea.
- No poner el logo a color sobre fondos oscuros o fotos con mucho detalle: ahí va la versión crema.

## Cómo se rehacen los archivos del logo

Los seis archivos del logo los genera `docs/brand/build_logo.py`: dibuja el símbolo y convierte el nombre a trazos con la misma letra Fraunces que carga el sitio. Toma el nombre de `src/config/site.js` y los colores de `src/styles/tokens.css`, así que si cambia alguno de los dos basta con volver a correrlo. Si cambia el dibujo, se edita el script. Necesita Python con `fonttools`, `brotli` y `uharfbuzz`, y haber corrido `npm install`:

```
python docs/brand/build_logo.py node_modules/@fontsource-variable/fraunces/files src/assets/brand
```

Después se rehacen los íconos de la pestaña del navegador y del celular, y las imágenes de redes sociales (ver abajo).

El script dice el tamaño de cada archivo (por ejemplo `logo-horizontal.svg 311x64`). Si cambia el del logo horizontal, se actualizan también `width` y `height` de su imagen en `src/components/Header.astro` y `src/components/Footer.astro`, para que la página reserve el espacio justo.

## Íconos del navegador y del celular

El símbolo también es el ícono de la pestaña del navegador (favicon) y el que aparece cuando alguien agrega el sitio a la pantalla de inicio de su celular. Están en `public/`:

| Archivo                | Tamaño  | Para qué                                                             |
| ---------------------- | ------- | -------------------------------------------------------------------- |
| `favicon.svg`          | vector  | La pestaña en navegadores actuales                                   |
| `favicon-32.png`       | 32×32   | La pestaña en navegadores viejos                                     |
| `apple-touch-icon.png` | 180×180 | iPhone y iPad; sobre fondo crema, porque iOS no acepta transparencia |
| `icon-192.png`         | 192×192 | Android, pantalla de inicio                                          |
| `icon-512.png`         | 512×512 | Android, pantalla de bienvenida                                      |

Los genera `docs/brand/build_favicons.mjs` a partir de `logo-symbol.svg`. Si cambia el símbolo, se corre después de `build_logo.py`:

```
node docs/brand/build_favicons.mjs
```

## Redes sociales

Las imágenes listas para subir están en `docs/brand/social/`. Súbelas tal cual, sin recortarlas antes.

| Archivo                          | Tamaño    | Dónde se sube                                                        |
| -------------------------------- | --------- | -------------------------------------------------------------------- |
| `perfil-1080.png`                | 1080×1080 | Foto de perfil de Facebook, Instagram y WhatsApp Business            |
| `google-logo-720.png`            | 720×720   | Logo del Perfil de Negocio de Google                                 |
| `facebook-portada-1640x624.jpg`  | 1640×624  | Foto de portada de la página de Facebook                             |
| `google-portada-1024x576.jpg`    | 1024×576  | Foto de portada del Perfil de Negocio de Google                      |
| `destacada-muebles-a-medida.png` | 1080×1920 | Portada de la historia destacada de Instagram sobre muebles a medida |
| `destacada-restauracion.png`     | 1080×1920 | Portada de la destacada de restauración                              |
| `destacada-reparacion.png`       | 1080×1920 | Portada de la destacada de reparación                                |
| `destacada-instalacion.png`      | 1080×1920 | Portada de la destacada de instalación                               |
| `destacada-contacto.png`         | 1080×1920 | Portada de la destacada de contacto                                  |

- Las redes recortan la foto de perfil y las destacadas en círculo; el dibujo ya tiene el margen para eso.
- El nombre de cada destacada se escribe en Instagram: la imagen solo lleva el ícono.
- Las portadas no llevan teléfono ni textos que caduquen. En el celular las redes recortan los lados, por eso el logo va al centro.
- La foto de las portadas es la principal del sitio, hecha con inteligencia artificial (ver [ai-images.md](ai-images.md)). Cuando tengas fotos reales de tu trabajo, conviene cambiarla.

Las hace `docs/brand/build_social.mjs` con el logo, los colores del sitio, la foto principal y los íconos de los servicios. Si cambia algo de eso, se vuelve a correr (después de `npm install`). Si cambió el nombre, un color o el dibujo del logo, corre antes `build_logo.py`:

```
node docs/brand/build_social.mjs
```
