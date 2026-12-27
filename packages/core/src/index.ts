export type RightsStatus = "private_capture" | "rights_holder_supplied" | "partner_licensed";
export type ListingType = "room" | "sublet" | "lease_transfer" | "studio" | "whole_property" | "homestay";
export type ConsentStatus = "not_asked" | "requested" | "granted" | "not_required" | "unsure";
export type GenderSplit = "M" | "F" | "M+F";

export interface ListingInput {
  title: string; suburb: string; type: ListingType;
  rentPerWeek: number; billsIncluded: boolean; estimatedBillsPerWeek?: number;
  bond?: number; availableFrom?: string; leaseWeeks?: number;
  bedrooms?: number; bathrooms?: number; housemates?: number;
  householdCount?: number; ageRange?: string; genderSplit?: GenderSplit;
  furnished?: boolean; ensuite?: boolean;
  consentStatus: ConsentStatus; rightsStatus: RightsStatus;
  sourceUrl?: string; lastConfirmedAt: string;
}

export function trueWeeklyCost(l: Pick<ListingInput,"rentPerWeek"|"billsIncluded"|"estimatedBillsPerWeek">): number {
  if (!Number.isFinite(l.rentPerWeek) || l.rentPerWeek < 0) throw new Error("rentPerWeek must be non-negative");
  const bills = l.billsIncluded ? 0 : Math.max(0, l.estimatedBillsPerWeek ?? 35);
  return Math.round((l.rentPerWeek + bills) * 100) / 100;
}

/** Lower is better: true cost plus $2 per PT minute, the proof-of-concept value rule. */
export function rankingScore(trueCost: number, ptMinutes: number): number {
  return Math.round((trueCost + 2 * Math.max(0, ptMinutes)) * 100) / 100;
}

export function freshnessScore(lastConfirmedAt: string, now = new Date()): number {
  const days = (now.getTime() - new Date(lastConfirmedAt).getTime()) / 86_400_000;
  if (!Number.isFinite(days) || days < 0) return 0;
  return Math.max(0, Math.round(100 * Math.exp(-days / 7)));
}
export function isExpired(lastConfirmedAt: string, type: ListingType, now = new Date()): boolean {
  const limitDays = type === "room" || type === "sublet" || type === "lease_transfer" ? 14 : 30;
  return (now.getTime() - new Date(lastConfirmedAt).getTime()) / 86_400_000 > limitDays;
}

export function canPublish(rights: RightsStatus): boolean {
  return rights === "rights_holder_supplied" || rights === "partner_licensed";
}
export function assertCanPublish(rights: RightsStatus): void {
  if (!canPublish(rights)) throw new Error("private_capture listings can never be published automatically");
}

export interface RiskInput { rentPerWeek: number; suburbMedianRent?: number; consentStatus: ConsentStatus; duplicatePhoto?: boolean; paymentBeforeInspection?: boolean; }
export function riskFlags(r: RiskInput): string[] {
  const flags: string[] = [];
  if (r.suburbMedianRent && r.rentPerWeek < r.suburbMedianRent * 0.55) flags.push("price_far_below_benchmark");
  if (r.consentStatus === "unsure") flags.push("sublet_consent_unsure");
  if (r.duplicatePhoto) flags.push("duplicate_photo");
  if (r.paymentBeforeInspection) flags.push("payment_before_inspection");
  return flags;
}

export function validateListing(l: ListingInput): string[] {
  const errors: string[] = [];
  if (!l.title.trim()) errors.push("title_required");
  if (!l.suburb.trim()) errors.push("suburb_required");
  if (!(l.rentPerWeek > 0)) errors.push("rent_must_be_positive");
  if (l.ageRange && !/^\d{2}\s*[\u2013-]\s*\d{2}$/.test(l.ageRange)) errors.push("age_range_format");
  if (l.householdCount !== undefined && l.householdCount < 0) errors.push("household_count_negative");
  return errors;
}
