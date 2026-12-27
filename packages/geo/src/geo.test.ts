import { describe, expect, it } from "vitest";
import { estimateCommute } from "./index";
describe("geo", () => it("estimate is labelled", () => {
  const e = estimateCommute(3, 6); expect(e.minutes).toBeGreaterThan(0); expect(e.basis).toContain("estimate");
}));
