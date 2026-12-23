import { expect, test } from "@playwright/test";
import { notFoundPath } from "./not-found-path.js";
import { sampleServicePath } from "./service-paths.js";

const EMAIL = "contacto@carpinterialagosdelbosque.com";
const pages = [
  "/",
  "/contacto",
  "/aviso-de-privacidad",
  sampleServicePath,
  notFoundPath,
];

/**
 * Elements that stick out sideways of an area or of the screen.
 * @param {import("@playwright/test").Page} page The page.
 * @param {string} area Selector of the box they belong to.
 * @param {string} selector Selector of the elements to check.
 * @returns {Promise<string[]>} The text of each element that does not fit.
 */
function outside(page, area, selector) {
  return page.evaluate(
    ([areaSelector, itemSelector]) => {
      const box = document.querySelector(areaSelector)?.getBoundingClientRect();
      if (!box) return [`no ${areaSelector}`];
      const left = Math.max(box.left, 0) - 1;
      const right =
        Math.min(box.right, document.documentElement.clientWidth) + 1;
      return [...document.querySelectorAll(itemSelector)].flatMap((element) => {
        const item = element.getBoundingClientRect();
        if (!item.width) return [];
        return item.left < left ||
          item.right > right ||
          element.scrollWidth > element.clientWidth + 1
          ? [(element.textContent ?? "").trim().slice(0, 40)]
          : [];
      });
    },
    [area, selector],
  );
}

test.describe("WhatsApp button and contact links", () => {
  for (const path of pages) {
    test(`${path} has a floating WhatsApp button with a first message`, async ({
      page,
    }) => {
      await page.goto(path);
      const button = page.getByRole("link", {
        name: "Escríbenos por WhatsApp",
        exact: true,
      });
      // The callout has a link with the same name: the floating one is the fixed one.
      const floating = button.and(page.locator(".whatsapp-button"));
      await expect(floating).toBeVisible();
      await expect(floating).toHaveCSS("position", "fixed");
      await expect(floating).toHaveAttribute("target", "_blank");
      await expect(floating).toHaveAttribute("rel", /noopener/);
      const url = new URL((await floating.getAttribute("href")) ?? "");
      expect(url.origin + url.pathname).toBe("https://wa.me/528181621059");
      expect(url.searchParams.get("text")).toMatch(/\S{3,}/);

      // A tap target of at least 44 px that stays on screen after scrolling to the end.
      const box = await floating.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await expect(floating).toBeInViewport();
      const sideways = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(sideways).toBe(false);
    });
  }

  test("the phone menu has a link to call; wide screens show no phone in the header", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");
    const phone = page
      .locator("header")
      .getByRole("link", { name: "+52 81 8162 1059" });
    if (isMobile) {
      // On a phone it is inside the menu.
      await page.getByRole("button", { name: "Abrir menú" }).click();
      await expect(phone).toBeVisible();
      await expect(phone).toHaveAttribute("href", "tel:+528181621059");
    } else {
      // The owner asked for no phone next to the header button (2026-11-24).
      for (const width of [1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        await expect(phone).toBeHidden();
      }
    }
  });

  test("on a short phone screen every link of the menu can be reached", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the menu is a side panel only on phones");
    await page.setViewportSize({ width: 390, height: 560 });
    await page.goto("/");
    await page.getByRole("button", { name: "Abrir menú" }).click();
    const menu = page.locator(".nav__links");
    const first = menu.getByRole("link", { name: "Inicio" });
    await expect(first).toBeInViewport();
    const phone = menu.getByRole("link", { name: "+52 81 8162 1059" });
    await phone.scrollIntoViewIfNeeded();
    await expect(phone).toBeInViewport();
    // The email is the last item of the menu.
    const email = menu.getByRole("link", { name: "Enviar correo" });
    await email.scrollIntoViewIfNeeded();
    await expect(email).toBeInViewport();
  });

  test("both WhatsApp links with the same name open the same chat", async ({
    page,
  }) => {
    await page.goto("/");
    const links = page.getByRole("link", {
      name: "Escríbenos por WhatsApp",
      exact: true,
    });
    await expect(links).toHaveCount(2);
    const hrefs = await links.evaluateAll((all) =>
      all.map((link) => link.getAttribute("href")),
    );
    expect(hrefs[0]).toBe(hrefs[1]);
  });

  test("the footer and the privacy notice link the email of the domain", async ({
    page,
  }) => {
    for (const [path, area] of [
      ["/", "footer"],
      ["/aviso-de-privacidad", ".privacy__contacts"],
    ]) {
      await page.goto(path);
      const link = page.locator(area).getByRole("link", { name: EMAIL });
      await expect(link, path).toBeVisible();
      await expect(link).toHaveAttribute("href", `mailto:${EMAIL}`);
    }
  });

  test("the long email pushes nothing off the footer or the phone menu", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the widths are set here, so one project is enough");
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const width of [
      320, 360, 390, 414, 768, 1024, 1279, 1280, 1440, 1920,
    ]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await page.waitForLoadState("networkidle");
      expect(
        await outside(page, "footer", "footer a, footer h2, footer p"),
        `footer at ${width} px`,
      ).toEqual([]);
      // Below 1024 px the header keeps its contacts inside the menu.
      if (width < 1024) {
        await page.getByRole("button", { name: "Abrir menú" }).click();
        const email = page.locator(".nav__panel").getByRole("link", {
          name: "Enviar correo",
        });
        await expect(email).toHaveAttribute("href", `mailto:${EMAIL}`);
        await expect
          .poll(() => outside(page, ".nav__panel", ".nav__panel a"), {
            message: `menu at ${width} px`,
          })
          .toEqual([]);
      }
    }
  });
});
