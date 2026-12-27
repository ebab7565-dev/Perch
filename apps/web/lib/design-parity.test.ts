import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const app = join(process.cwd(), "apps/web/app");
const read = (p: string) => readFileSync(join(app, p), "utf8");

describe("POC design parity contracts", () => {
  it("banner matches POC: four links, no campus selector", () => {
    const layout = read("layout.tsx");
    for (const label of ["All places", "Shortlist", "Compare", "Post a listing"])
      expect(layout).toContain(label);
    expect((layout.split("aria-label=\"Main\"")[1] ?? "").split("</nav>")[0] ?? "").not.toContain("Room wanted");
  });
  it("home is Photo-variant parity: headline, four fields, refine, proof facts", () => {
    const home = read("page.tsx"); const bar = read("SearchBar.tsx");
    expect(home).toContain("Find student housing");
    expect(home).toContain("Have a room to fill? Post a listing");
    for (const label of ["Campus", "Suburb or stop", "Listing type", "Max per week", "Refine", "Move in by"])
      expect(bar).toContain(label);
    for (const fact of ["True weekly cost", "Ranked by PT time", "Scam"])
      expect(home).toContain(fact);
  });
  it("search has filter rail, chips, four sorts, no campus selector", () => {
    const search = read("search/page.tsx");
    for (const s of ["filterRail", "More filters", "chips", "Best value (cost + commute)",
      "True weekly cost, low first", "PT time to campus, fastest first", "Freshest first"])
      expect(search).toContain(s);
    expect(search).not.toContain("<label>Campus");
  });
  it("card is carsales parity: three specs, household box, flush View source", () => {
    const card = read("ListingCard.tsx");
    for (const s of ["View source", "household", "heartBtn", "compareBtn", "best value",
      "Illustrative listing", "Direct listing"])
      expect(card).toContain(s);
    expect(card).not.toContain("living there</");
    expect(card).not.toContain("tap for details");
  });
  it("compare has eight rows and best marks; shortlist has Compare these", () => {
    const compare = read("compare/page.tsx");
    for (const row of ["Rent & bills", "PT to campus", "Distance", "Value score",
      "Bed / bath", "Furnished / ensuite", "Available", "Source", "bestTag"])
      expect(compare).toContain(row);
    expect(read("shortlist/page.tsx")).toContain("Compare these");
  });
  it("no gradients or emoji icons in the design layer", () => {
    const css = read("globals.css");
    expect(css).not.toContain("linear-gradient");
    expect(css).not.toContain("radial-gradient");
    for (const f of ["layout.tsx", "page.tsx", "ListingCard.tsx"])
      expect(read(f)).not.toMatch(/[\u{1F300}-\u{1FAFF}]/u);
  });
});
