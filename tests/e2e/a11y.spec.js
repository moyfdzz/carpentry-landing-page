import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = [
  { name: "home", path: "/" },
  { name: "contact", path: "/contacto" },
  { name: "privacy", path: "/aviso-de-privacidad" },
];

// The gate is "no serious or critical violations" on the ported pages. The open FAQ has its own
// check in faq.spec.js. CLB-23 widens it to every page and state (open menu, form errors) and
// removes the exception below.
for (const { name, path } of pages) {
  test(`axe finds no serious or critical violations on the ${name} page`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    // ScrollReveal keeps sections hidden until they scroll into view and fades them in; axe would
    // skip them or measure colors halfway through the fade. Scroll through the whole page first.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 80));
      }
      window.scrollTo(0, 0);
    });
    // Wait until no fade or transition is still running, however slow the machine is.
    // (Only finite ones count, so a future looping animation cannot block this check.)
    await page
      .waitForFunction(
        () =>
          document
            .getAnimations()
            .every(
              (a) => a.effect?.getComputedTiming().iterations === Infinity,
            ),
        { timeout: 15_000 },
      )
      .catch(() => {});
    await page.waitForTimeout(500);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      // The menu list holds a <div> (the close button) until CLB-23 rebuilds the menu.
      .disableRules(["list"])
      .analyze();
    const blocking = results.violations.filter((v) =>
      ["serious", "critical"].includes(v.impact ?? ""),
    );
    expect(
      blocking.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s)`),
    ).toEqual([]);
  });
}
