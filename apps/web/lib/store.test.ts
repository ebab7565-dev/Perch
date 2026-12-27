import { beforeEach, describe, expect, it } from "vitest";
import type { ListingInput } from "@perch/core";
import { MemoryRepository, confirmRightsHolder, devModerationAllowed, expireStale, listWanted, moderate,
  moderationQueue, postWanted, publicSearch, reconfirm, reportListing, saveCapture,
  sendEnquiry, setRepository, submitListing } from "./store";
const input: ListingInput = { title:"Sunny room near Clayton station", suburb:"Clayton", campusSlug:"monash-clayton",
  type:"room", rentPerWeek:250, billsIncluded:false, estimatedBillsPerWeek:30, bond:1000,
  availableFrom:"2027-02-01", leaseWeeks:26, bedrooms:4, bathrooms:2, householdCount:3,
  ageRange:"19–23", genderSplit:"M+F", consentStatus:"not_required",
  rightsStatus:"rights_holder_supplied", rightToListDeclared:true, lastConfirmedAt:new Date().toISOString() };
beforeEach(() => setRepository(new MemoryRepository()));
describe("phase1 loop: submission -> moderation -> publish -> search -> expire", () => {
  it("full loop with audit, enquiry relay, report demotion and reconfirm", () => {
    const sub = submitListing(input, "poster@example.com");
    expect(sub.ok).toBe(true);
    const id = sub.listing!.id;
    expect(publicSearch({})).toEqual([]); // held for moderation
    expect(moderationQueue().pending.map(l=>l.id)).toEqual([id]);
    expect(moderate(id, "approve").ok).toBe(true);
    expect(publicSearch({ suburb:"clayton" }).map(l=>l.id)).toEqual([id]);
    expect(JSON.stringify(publicSearch({}))).not.toContain("poster@example.com"); // relay-only contact
    expect(sendEnquiry(id, "Hi, is this still available for Feb?", "student@example.com").ok).toBe(true);
    // expiry: rooms lapse after 7 days without reconfirmation
    expect(expireStale(new Date(Date.now() + 8 * 86_400_000))).toBe(1);
    expect(publicSearch({})).toEqual([]);
    const rec = reconfirm(id, sub.reconfirmToken!);
    expect(rec.ok).toBe(true);
    expect(reconfirm(id, sub.reconfirmToken!).ok).toBe(false); // token single-use
    expect(publicSearch({}).map(l=>l.id)).toEqual([id]);
    // three reports demote back to moderation
    reportListing(id, "looks like a scam"); reportListing(id, "duplicate"); reportListing(id, "no reply");
    expect(publicSearch({})).toEqual([]);
    expect(moderationQueue().audit.length).toBeGreaterThan(4);
  });
  it("reject and request-changes keep listings out of search", () => {
    const a = submitListing(input, "a@example.com").listing!;
    expect(moderate(a.id, "request_changes").listing?.status).toBe("changes_requested");
    const b = submitListing({...input, title:"Another room in Oakleigh area", suburb:"Oakleigh"}, "b@example.com").listing!;
    expect(moderate(b.id, "reject").listing?.status).toBe("rejected");
    expect(publicSearch({})).toEqual([]);
  });
  it("validation, duplicate and risk flags on submission", () => {
    expect(submitListing({...input, rightToListDeclared:false}, "a@example.com").errors)
      .toContain("right_to_list_declaration_required");
    submitListing(input, "a@example.com");
    const dup = submitListing(input, "b@example.com");
    expect(dup.listing?.riskFlags).toContain("possible_duplicate");
    const scam = submitListing({...input, title:"Cheap sublet must go today", type:"sublet", rentPerWeek:90,
      consentStatus:"unsure", description:"pay bond now to secure"}, "c@example.com");
    expect(scam.listing?.riskFlags).toEqual(expect.arrayContaining(["price_unusually_low","sublet_consent_unsure","payment_before_inspection"]));
  });
  it("private capture cannot publish until rights holder confirms", () => {
    const cap = saveCapture({...input, rightsStatus:"private_capture"}, true);
    expect(cap.ok).toBe(true);
    expect(moderate(cap.listing!.id, "approve").ok).toBe(false);
    expect(publicSearch({})).toEqual([]);
    expect(confirmRightsHolder(cap.listing!.id, false).ok).toBe(false);
    expect(confirmRightsHolder(cap.listing!.id, true).ok).toBe(true);
    expect(moderate(cap.listing!.id, "approve").ok).toBe(true);
    expect(publicSearch({}).map(l=>l.id)).toEqual([cap.listing!.id]);
    expect(saveCapture(input, false).ok).toBe(false); // attestation required
  });
  it("wanted board post, match count and expiry", () => {
    const sub = submitListing(input, "a@example.com").listing!;
    moderate(sub.id, "approve");
    const w = postWanted({ campusSlug:"monash-clayton", suburbs:["Clayton"], maxTrueCost:300, types:["room"] });
    expect(w.ok).toBe(true);
    expect(listWanted("monash-clayton")[0]?.matchCount).toBe(1);
    expect(postWanted({ campusSlug:"monash-clayton", suburbs:[], maxTrueCost:300, types:[], notes:"call 0412 345 678" }).ok).toBe(false);
  });
  it("rate limit stub blocks floods", () => {
    let last = { ok: true, errors: [] as string[] };
    for (let i = 0; i < 12; i++) last = submitListing({...input, title:`Room number ${i} in Clayton`}, "a@example.com", "flood");
    expect(last.ok).toBe(false);
    expect(last.errors).toContain("rate_limited_try_later");
  });
  it("critic fixes: seed-flag spoof, contact in title, confirm guard, payload, report reset", () => {
    // Client-supplied illustrative flag must not bypass moderation/expiry.
    const spoof = submitListing({ ...input, illustrative: true } as never, "a@example.com");
    expect(spoof.listing?.illustrative).toBe(false);
    expect(publicSearch({ includeIllustrative: true })).toEqual([]);
    // Contact details in any public field are rejected, including via capture.
    expect(submitListing({ ...input, title: "Room call 0412 345 678 now" }, "a@example.com").ok).toBe(false);
    expect(saveCapture({ ...input, description: "email me at a@b.com" }, true).ok).toBe(false);
    // Confirm-rights cannot demote a published listing or resurrect a removed one.
    moderate(spoof.listing!.id, "approve");
    expect(confirmRightsHolder(spoof.listing!.id, true).ok).toBe(false);
    expect(publicSearch({}).map(l => l.id)).toEqual([spoof.listing!.id]);
    // Public payload is allowlisted: no internal bookkeeping.
    const payload = JSON.stringify(publicSearch({}));
    for (const k of ["poster@example.com", "duplicateOf", "reportCount", "photoNames", "rightToListDeclared"])
      expect(payload).not.toContain(k);
    // Reports demote at 3, re-approval resets the count (not one-report kill).
    reportListing(spoof.listing!.id, "x", "r1"); reportListing(spoof.listing!.id, "x", "r2");
    reportListing(spoof.listing!.id, "x", "r3");
    expect(publicSearch({})).toEqual([]);
    expect(moderate(spoof.listing!.id, "approve").ok).toBe(true);
    reportListing(spoof.listing!.id, "x", "r4");
    expect(publicSearch({}).map(l => l.id)).toEqual([spoof.listing!.id]);
    // Confirmed captures get risk flags + PT estimate, not empty defaults.
    const cap = saveCapture({ ...input, title: "Cheap room must go today", rentPerWeek: 150,
      consentStatus: "unsure", type: "sublet" }, true);
    expect(confirmRightsHolder(cap.listing!.id, true).ok).toBe(true);
    const queued = moderationQueue().pending.find(l => l.id === cap.listing!.id)!;
    expect(queued.riskFlags).toEqual(expect.arrayContaining(["price_unusually_low", "sublet_consent_unsure"]));
    expect(queued.ptMinutes).toBeGreaterThan(0);
  });
  it("dev moderation gate is off by default and always off in production", () => {
    expect(devModerationAllowed({})).toBe(false);
    expect(devModerationAllowed({ PERCH_ALLOW_DEV_MODERATION: "1" })).toBe(true);
    expect(devModerationAllowed({ PERCH_ALLOW_DEV_MODERATION: "1", PERCH_PRODUCTION_MODE: "1" })).toBe(false);
  });
});
