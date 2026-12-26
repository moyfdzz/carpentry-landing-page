// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Lighthouse CI skips a block whose pattern matches no measured page and says nothing, so a
// page added to the list without its own block, or a changed port, would leave it with no
// weight limit while the job stays green.
const config = JSON.parse(
  readFileSync(new URL("../lighthouserc.json", import.meta.url), "utf8"),
);

/** @type {string[]} */
const urls = config.ci.collect.url;

/** @type {{ matchingUrlPattern: string, assertions: Record<string, unknown> }[]} */
const blocks = config.ci.assert.assertMatrix;

const weightBlocks = blocks.filter(
  (block) =>
    "resource-summary:total:size" in block.assertions &&
    "resource-summary:image:size" in block.assertions,
);

describe("the weight budgets of Lighthouse CI", () => {
  it.each(urls)(
    "%s has exactly one block with a total and an image limit",
    (url) => {
      const matching = weightBlocks.filter((block) =>
        new RegExp(block.matchingUrlPattern).test(url),
      );
      expect(matching).toHaveLength(1);
    },
  );

  it("has no weight block that matches no measured page", () => {
    const unused = weightBlocks.filter(
      (block) =>
        !urls.some((url) => new RegExp(block.matchingUrlPattern).test(url)),
    );
    expect(unused.map((block) => block.matchingUrlPattern)).toEqual([]);
  });

  it("limits the script files of every page", () => {
    const everyPage = blocks.find((block) => block.matchingUrlPattern === ".*");
    expect(everyPage?.assertions).toHaveProperty([
      "resource-summary:script:size",
    ]);
  });
});
