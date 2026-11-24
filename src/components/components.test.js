// @vitest-environment node
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it } from "vitest";
import Badge from "./Badge.astro";
import Button from "./Button.astro";
import Card from "./Card.astro";
import Section from "./Section.astro";

/**
 * Renders a component to HTML with some slot text.
 * @param {import("astro/runtime/server/index.js").AstroComponentFactory} component The component.
 * @param {Record<string, unknown>} [props] Props to pass.
 * @returns {Promise<string>} The HTML.
 */
async function render(component, props = {}) {
  const container = await AstroContainer.create();
  return container.renderToString(component, {
    props,
    slots: { default: "Texto" },
  });
}

describe("Button", () => {
  it("is a real link when it has an href", async () => {
    const html = await render(Button, { href: "/contacto" });
    expect(html).toMatch(/<a[^>]*href="\/contacto"/);
    expect(html).not.toContain("<button");
    expect(html).not.toContain("onclick");
  });

  it("is a real button, of type button by default, without an href", async () => {
    const html = await render(Button);
    expect(html).toMatch(/<button[^>]*type="button"/);
    expect(html).not.toContain("<a ");
  });

  it("can submit a form", async () => {
    expect(await render(Button, { type: "submit" })).toMatch(
      /<button[^>]*type="submit"/,
    );
  });

  it("keeps its own attributes and adds rel to links that open a new tab", async () => {
    const html = await render(Button, {
      href: "/x",
      target: "_blank",
      "aria-label": "Abrir",
    });
    expect(html).toContain('href="/x"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('aria-label="Abrir"');
  });

  it("applies the variant and any extra class", async () => {
    const html = await render(Button, {
      variant: "secondary",
      class: "about__button",
    });
    expect(html).toContain("btn--secondary");
    expect(html).toContain("about__button");
  });
});

describe("Section", () => {
  it("renders a section with an id and a tone", async () => {
    const html = await render(Section, { id: "services", tone: "surface" });
    expect(html).toMatch(/<section[^>]*id="services"/);
    expect(html).toContain("section--surface");
    expect(html).toContain("Texto");
  });
});

describe("Card", () => {
  it("renders an article by default and the tag it is asked for", async () => {
    expect(await render(Card)).toMatch(/<article/);
    expect(await render(Card, { as: "li" })).toMatch(/<li/);
  });
});

describe("Badge", () => {
  it("renders its text with a tone", async () => {
    const html = await render(Badge, { tone: "outline" });
    expect(html).toContain("badge--outline");
    expect(html).toContain("Texto");
  });
});
