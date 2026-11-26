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
});
