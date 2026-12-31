import { expect, test } from "@playwright/test";

test.describe("FAQ", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
  });

  test("every question is a native disclosure with no script links", async ({
    page,
  }) => {
    const faq = page.locator("#FAQ");
    const questions = faq.locator(".accordion__item");
    expect(await questions.count()).toBeGreaterThan(0);
    for (const question of await questions.all()) {
      expect(await question.evaluate((element) => element.tagName)).toBe(
        "DETAILS",
      );
      await expect(question.locator(":scope > summary")).toHaveCount(1);
    }
    await expect(faq.locator('[href^="javascript:"]')).toHaveCount(0);
    await expect(faq.locator("[onclick]")).toHaveCount(0);
  });

  test("has no duplicate ids on the page", async ({ page }) => {
    const duplicates = await page.evaluate(() => {
      const ids = [...document.querySelectorAll("[id]")].map(
        (element) => element.id,
      );
      return ids.filter((id, index) => ids.indexOf(id) !== index);
    });
    expect(duplicates).toEqual([]);
  });

  test("opens and closes a question with the keyboard", async ({ page }) => {
    const question = page.locator("#FAQ .accordion__item").first();
    const summary = question.locator("summary");
    const answer = question.locator(".answer__text");
    await summary.scrollIntoViewIfNeeded();
    await summary.focus();
    await expect(summary).toBeFocused();
    await expect(answer).toBeHidden();

    await page.keyboard.press("Enter");
    await expect(question).toHaveAttribute("open", "");
    await expect(answer).toBeVisible();

    await page.keyboard.press("Space");
    await expect(question).not.toHaveAttribute("open");
  });

  test("opening a question leaves the open one above it where it is", async ({
    page,
  }) => {
    // Closing the first one would pull the second one up, out of the screen on a phone.
    const questions = page.locator("#FAQ .accordion__item");
    await questions.nth(0).locator("summary").click();
    await expect(questions.nth(0)).toHaveAttribute("open", "");
    await questions.nth(1).locator("summary").click();
    await expect(questions.nth(1)).toHaveAttribute("open", "");
    await expect(questions.nth(0)).toHaveAttribute("open", "");
  });

  test("every question is a card with a summary tall enough to tap", async ({
    page,
  }) => {
    for (const question of await page.locator("#FAQ .accordion__item").all()) {
      const radius = await question.evaluate((element) =>
        parseFloat(getComputedStyle(element).borderTopLeftRadius),
      );
      expect(radius).toBeGreaterThan(0);
      const box = await question.locator("summary").boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });

  /**
   * Where the title block, the questions, the section and the site header are on the screen.
   * @param {import("@playwright/test").Page} page The page to measure.
   * @returns {Promise<Record<"title" | "questions" | "section" | "header", { top: number, bottom: number, left: number, right: number }>>} The four boxes.
   */
  const boxes = (page) =>
    page.evaluate(() => {
      /**
       * @param {string} selector A CSS selector.
       * @returns {{ top: number, bottom: number, left: number, right: number }} Its box.
       */
      const box = (selector) => {
        const rect = document.querySelector(selector)?.getBoundingClientRect();
        if (!rect) throw new Error(`No ${selector}`);
        return {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          right: rect.right,
        };
      };
      return {
        title: box(".FAQ__header"),
        questions: box("#FAQ .accordion"),
        section: box("#FAQ"),
        header: box(".header"),
      };
    });

  test("the title sits beside the questions and stays in view from laptop width up", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const width of [1024, 1440, 1920]) {
      await page.goto("/");
      // Short enough for the questions to be taller than the screen.
      await page.setViewportSize({ width, height: 500 });
      await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: "instant" }),
      );
      const start = await boxes(page);
      expect(start.title.right, `at ${width} px`).toBeLessThanOrEqual(
        start.questions.left,
      );
      expect(
        Math.abs(start.title.top - start.questions.top),
        `at ${width} px`,
      ).toBeLessThanOrEqual(1);

      // Reached by its link, the section stops where the title sticks: still level.
      await page.goto("/#FAQ");
      await expect
        .poll(async () => {
          const linked = await boxes(page);
          return Math.abs(linked.title.top - linked.questions.top);
        }, `linked at ${width} px`)
        .toBeLessThanOrEqual(1);

      // With the last question at the bottom of the screen, the first ones are gone and the
      // title is still there, under the header and inside its section.
      await page
        .locator("#FAQ .accordion__item")
        .last()
        .evaluate((element) =>
          element.scrollIntoView({ block: "end", behavior: "instant" }),
        );
      const scrolled = await boxes(page);
      expect(scrolled.questions.top, `at ${width} px`).toBeLessThan(0);
      expect(scrolled.title.top, `at ${width} px`).toBeGreaterThanOrEqual(
        scrolled.header.bottom,
      );
      expect(scrolled.title.bottom, `at ${width} px`).toBeLessThanOrEqual(
        scrolled.section.bottom + 1,
      );

      // Past the section the title leaves with it instead of covering what follows.
      await page.evaluate(() =>
        document
          .querySelector("#FAQ")
          ?.scrollIntoView({ block: "end", behavior: "instant" }),
      );
      await page.mouse.wheel(0, 300);
      await expect
        .poll(async () => {
          const after = await boxes(page);
          return after.title.bottom - after.section.bottom;
        })
        .toBeLessThanOrEqual(1);
    }
  });

  test("the title is above the questions below laptop width", async ({
    page,
  }) => {
    for (const width of [320, 390, 768, 1023]) {
      await page.setViewportSize({ width, height: 800 });
      const { title, questions } = await boxes(page);
      expect(title.bottom, `at ${width} px`).toBeLessThanOrEqual(questions.top);
      expect(
        Math.abs(title.left - questions.left),
        `at ${width} px`,
      ).toBeLessThanOrEqual(1);
    }
  });
});
