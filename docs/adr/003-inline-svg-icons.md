# ADR-003 Icons as inline SVG components

Status: Accepted
Date: 2026-11-24
Tickets: CLB-13

## Context

The old site used Font Awesome as an icon font: one stylesheet and font files with about 2,000 icons, to show eight. The plan named `astro-icon` (with Lucide and simple-icons) as its replacement. Astro 7 imports an `.svg` file as a component that renders it inline, with no extra package.

## Decision

- Interface icons (arrows, menu, close, phone, mail) come from Lucide through `lucide-static`, and brand logos (Facebook, Instagram, WhatsApp) from `simple-icons`. Both are pinned npm packages.
- A component imports each icon it uses, for example `import Menu from "lucide-static/icons/menu.svg"`, and renders `<Menu class="icon" aria-hidden="true" />`. The SVG ends up inline in the HTML; nothing is downloaded at run time.
- Interface icons take the class `icon` from `global.css`: 1em, in the color of the text around them. Icons next to text or inside a labeled link or button are `aria-hidden`.
- The footer Facebook and Instagram logos keep their networks' own colors (owner decision, 2026-11-24), from tokens in `tokens.css`.

## Consequences

- No icon font, no CDN request and no icon stylesheet. A page carries only the icons it shows.
- No integration to configure or update besides the two icon packages, which Dependabot tracks.
- Each icon is an explicit import, so a typo fails the build.
- Licenses: Lucide is ISC (with parts from Feather, MIT), © Lucide Contributors and Cole Bemis; simple-icons is CC0. The inlined SVGs drop the license comment of each file, so this record carries the notice.
- simple-icons logos keep their `<title>`, which shows as a tooltip; it is hidden from screen readers with the rest of the SVG.

## Rejected alternatives

- `astro-icon`: does the same through an integration and Iconify JSON packs; one more dependency and config for eight icons.
- Keeping Font Awesome self-hosted: the full stylesheet and fonts for a few icons, and its brand logos are not in the networks' current colors.
- An SVG sprite file: one more request and a build step to keep in sync, for no gain at this size.
