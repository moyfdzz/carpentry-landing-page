import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = [
  { name: "home", path: "/" },
  { name: "contact", path: "/contacto" },
];

// Fails on critical violations only, on purpose: serious ones are not gated yet on the ported
// pages. CLB-23 widens this to every page and state and turns the gate into "no serious or
// critical".
for (const { name, path } of pages) {
  test(`axe finds no critical violations on the ${name} page`, async ({
    page,
  }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    const critical = results.violations.filter((v) => v.impact === "critical");
    expect(critical.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual(
      [],
    );
  });
}
