import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

vi.mock("./campuses/campus-data", () => ({
  loadPublicCampuses: async () => [
    { id: "1", name: "University of Ibadan", city: "Ibadan" },
    { id: "2", name: "Covenant University", city: "Ota" },
  ],
}));
vi.mock("./apply/apply-data", () => ({
  loadApplicationWindow: async () => ({ state: "closed", next: null }),
}));

import PublicHomePage from "./page";

afterEach(cleanup);

async function renderHome() {
  return render(await PublicHomePage());
}

describe("Public home", () => {
  it("leads with a campus search and the campuses that have a chapter", async () => {
    await renderHome();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "A path from student to builder, on your campus."
    );
    const search = screen.getByRole("search");
    expect(search).toHaveAttribute("action", "/campuses");
    expect(screen.getByLabelText("Your campus or city")).toHaveAttribute(
      "name",
      "q"
    );
    expect(
      screen.getByRole("link", { name: /University of Ibadan/ })
    ).toHaveAttribute("href", "/campuses?q=University%20of%20Ibadan");
    expect(
      screen.getByRole("heading", { name: "How a chapter works", level: 2 })
    ).toBeInTheDocument();
  });

  it("says when applications are closed and links to the apply page", async () => {
    await renderHome();

    expect(
      screen.getByText(
        "Applications are closed. Dates for the next cohort have not been announced yet."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "How to start a chapter" })
    ).toHaveAttribute("href", "/apply");
  });

  it("makes no promise the platform does not keep", async () => {
    const { container } = await renderHome();
    const text = container.textContent ?? "";

    // AGENTS.md section 6
    for (const word of ["investor", "publication", "ranking", "badge"]) {
      expect(text.toLowerCase()).not.toContain(word);
    }
    expect(text).not.toContain("—");
  });
});
