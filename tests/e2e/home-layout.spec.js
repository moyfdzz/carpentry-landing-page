import { expect, test } from "@playwright/test";

// The layout of the home page (CLB-45): even space between sections, text that reads well and a
// footer without repeats.
test.describe("Home page layout", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
  });

  test("the sections follow each other with one even space", async ({
    page,
  }) => {
    const gaps = await page.evaluate(() => {
      const sections = ["#home", "#about", "#services", "#process", "#FAQ"].map(
        (id) => document.querySelector(id),
      );
      return sections.slice(1).map((section, index) => {
        const previous = sections[index];
        return Math.round(
          (section?.getBoundingClientRect().top ?? 0) -
            (previous?.getBoundingClientRect().bottom ?? 0),
        );
      });
    });
    expect(new Set(gaps).size).toBe(1);
    expect(gaps[0]).toBeGreaterThanOrEqual(64);
    expect(gaps[0]).toBeLessThanOrEqual(160);
  });

  test("no text is justified and running text keeps a readable line", async ({
    page,
  }) => {
    const texts = await page.evaluate(() =>
      [...document.querySelectorAll("main p, footer p")].map((element) => {
        const style = getComputedStyle(element);
        return {
          align: style.textAlign,
          // Characters that fit in a line: the width over half the font size, about the width
          // of an average letter.
          fits: Math.round(
            (element.getBoundingClientRect().width -
              parseFloat(style.paddingLeft) -
              parseFloat(style.paddingRight)) /
              (parseFloat(style.fontSize) * 0.5),
          ),
          ratio: parseFloat(style.lineHeight) / parseFloat(style.fontSize),
          long: (element.textContent ?? "").trim().length > 80,
        };
      }),
    );
    expect(texts.length).toBeGreaterThan(10);
    for (const text of texts) expect(text.align).not.toBe("justify");
    const paragraphs = texts.filter((text) => text.long);
    expect(paragraphs.length).toBeGreaterThan(0);
    for (const text of paragraphs) {
      expect(text.fits).toBeLessThanOrEqual(80);
      expect(text.ratio).toBeGreaterThanOrEqual(1.4);
    }
  });

  test("the intro of the hero is centered on the page", async ({ page }) => {
    const offset = await page.evaluate(() => {
      const box = document
        .querySelector(".hero__description")
        ?.getBoundingClientRect();
      return box
        ? Math.abs(
            (box.left + box.right) / 2 -
              document.documentElement.clientWidth / 2,
          )
        : Infinity;
    });
    expect(offset).toBeLessThanOrEqual(1);
  });

  test("the arrow of a question points down when closed and up when open", async ({
    page,
  }) => {
    const question = page.locator("#FAQ .accordion__item").first();
    const arrow = question.locator(".accordion__icon");
    await question.scrollIntoViewIfNeeded();
    await expect(arrow).toHaveCSS("transform", "none");
    await question.locator("summary").click();
    // A half turn: matrix(-1, 0, 0, -1, 0, 0).
    await expect(arrow).toHaveCSS(
      "transform",
      /^matrix\(-1, 0, 0, -1, 0, 0\)$/,
    );
  });

  test("the footer headings match and no link is there twice", async ({
    page,
  }) => {
    const footer = await page.evaluate(() => ({
      headings: [...document.querySelectorAll(".footer h2")].map((heading) => {
        const style = getComputedStyle(heading);
        return `${style.fontSize} ${style.fontWeight} ${style.marginBottom}`;
      }),
      links: [...document.querySelectorAll(".footer__link a")].map((link) =>
        link.getAttribute("href"),
      ),
    }));
    expect(footer.headings.length).toBeGreaterThan(1);
    expect(new Set(footer.headings).size).toBe(1);
    expect(new Set(footer.links).size).toBe(footer.links.length);
  });

  test("the floating button stays off the text from tablet width up", async ({
    page,
  }) => {
    for (const width of [768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const clear = await page.evaluate(() => {
        const button = document
          .querySelector(".whatsapp-button")
          ?.getBoundingClientRect();
        const content = document
          .querySelector(".hero__container")
          ?.getBoundingClientRect();
        return button && content ? button.left - content.right : -1;
      });
      expect(clear, `at ${width} px`).toBeGreaterThanOrEqual(0);
      // A larger browser font makes the button larger, but not the margin it sits in.
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "93.75%";
      });
      const large = await page.evaluate(() => {
        const button = document
          .querySelector(".whatsapp-button")
          ?.getBoundingClientRect();
        const content = document
          .querySelector(".hero__container")
          ?.getBoundingClientRect();
        return button && content
          ? { clear: button.left - content.right, size: button.width }
          : { clear: -1, size: 0 };
      });
      expect(large.clear, `large font at ${width} px`).toBeGreaterThanOrEqual(
        0,
      );
      // Capped by the margin: on a tablet it may end a little under the usual 44 px.
      expect(large.size, `large font at ${width} px`).toBeGreaterThanOrEqual(
        40,
      );
      await page.evaluate(() => {
        document.documentElement.style.fontSize = "";
      });
    }
  });
});
