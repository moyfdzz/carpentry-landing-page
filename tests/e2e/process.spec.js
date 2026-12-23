import { expect, test } from "@playwright/test";

// Phone, tablet, laptop and desktop, plus the narrowest phone still in use.
const WIDTHS = [320, 390, 768, 1024, 1440, 1920];

test.describe("how we work", () => {
  test("is an ordered list of five steps between the services and the questions", async ({
    page,
  }) => {
    await page.goto("/");
    const section = page.locator("#process");
    await expect(section.locator("h2")).toHaveCount(1);
    await expect(section.locator("h2")).toHaveText("Cómo trabajamos");
    const steps = section.getByRole("list").getByRole("listitem");
    await expect(steps).toHaveCount(5);
    await expect(section.locator("ol")).toHaveCount(1);
    // Each step has its own title, and its number is text a screen reader can read.
    await expect(section.locator("li h3")).toHaveCount(5);
    await expect(section.locator("li .process__number")).toHaveText([
      "1",
      "2",
      "3",
      "4",
      "5",
    ]);
    await expect(section.locator("[aria-hidden]")).toHaveCount(0);
    await expect(steps.nth(1)).toContainText("La visita es gratis");
    const order = await page
      .locator("main section[id]")
      .evaluateAll((all) => all.map((element) => element.id));
    expect(order.slice(order.indexOf("services"))).toEqual([
      "services",
      "process",
      "FAQ",
    ]);
  });

  test("every step fits inside the screen", async ({ page, isMobile }) => {
    test.skip(
      isMobile,
      "the widths are set here: the desktop project covers it",
    );
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const boxes = await page
        .locator("#process li, #process li h3, #process li p")
        .evaluateAll((all) =>
          all.map((element) => {
            const box = element.getBoundingClientRect();
            return { left: box.left, right: box.right, width: box.width };
          }),
        );
      expect(boxes.length, `${width} px`).toBe(15);
      for (const box of boxes) {
        expect(box.width, `${width} px`).toBeGreaterThan(0);
        expect(box.left, `${width} px`).toBeGreaterThanOrEqual(0);
        expect(box.right, `${width} px`).toBeLessThanOrEqual(width);
      }
    }
  });
});
