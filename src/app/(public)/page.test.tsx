import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import PublicHomePage from "./page";

describe("Public home", () => {
  it("explains BTE Campus and links to the campus finder", () => {
    render(<PublicHomePage />);

    expect(
      screen.getByRole("heading", { name: "BTE Campus", level: 1 })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "How a chapter works", level: 2 })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Find your campus" })
    ).toHaveAttribute("href", "/campuses");
  });

  it("makes no promise the platform does not keep", () => {
    const { container } = render(<PublicHomePage />);
    const text = container.textContent ?? "";

    // AGENTS.md section 6
    for (const word of ["investor", "publication", "ranking", "badge"]) {
      expect(text.toLowerCase()).not.toContain(word);
    }
    expect(text).not.toContain("—");
  });
});
