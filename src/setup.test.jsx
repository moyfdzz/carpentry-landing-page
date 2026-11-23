import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

// Checks the unit test setup itself (jsdom, Testing Library, jest-dom matchers).
// Real unit tests live next to the code they cover and arrive with their tickets.
describe("unit test setup", () => {
  it("renders React components into a jsdom document", () => {
    render(<button type="button">Contáctanos</button>);
    expect(screen.getByRole("button", { name: "Contáctanos" })).toBeVisible();
  });

  it("cleans up between tests", () => {
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
