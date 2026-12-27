import { describe, expect, it } from "vitest";
import { assertCanPublish, canPublish, freshnessScore, isExpired, rankingScore, riskFlags, trueWeeklyCost, validateListing } from "./index";
const base = { title:"Room in Clayton", suburb:"Clayton", type:"room" as const, rentPerWeek:250, billsIncluded:false, estimatedBillsPerWeek:30, consentStatus:"granted" as const, rightsStatus:"rights_holder_supplied" as const, lastConfirmedAt:"2026-12-27T00:00:00Z" };
describe("core", () => {
  it("true cost adds estimated bills only when not included", () => {
    expect(trueWeeklyCost(base)).toBe(280);
    expect(trueWeeklyCost({...base,billsIncluded:true})).toBe(250);
  });
  it("ranking charges $2 per PT minute", () => expect(rankingScore(280, 20)).toBe(320));
  it("freshness decays and rooms expire at 14 days", () => {
    const now = new Date("2026-12-27T00:00:00Z");
    expect(freshnessScore("2026-12-27T00:00:00Z", now)).toBe(100);
    expect(isExpired("2026-12-01T00:00:00Z", "room", now)).toBe(true);
  });
  it("private capture can never publish", () => {
    expect(canPublish("private_capture")).toBe(false);
    expect(() => assertCanPublish("private_capture")).toThrow();
    expect(canPublish("partner_licensed")).toBe(true);
  });
  it("risk flags and validation", () => {
    expect(riskFlags({rentPerWeek:100, suburbMedianRent:300, consentStatus:"unsure"})).toContain("price_far_below_benchmark");
    expect(validateListing(base)).toEqual([]);
    expect(validateListing({...base,title:""})).toContain("title_required");
  });
});
