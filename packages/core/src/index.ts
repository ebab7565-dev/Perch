export type RightsStatus = "private_capture" | "rights_holder_supplied" | "partner_licensed";
export type ListingType = "room" | "sublet" | "lease_transfer" | "studio" | "whole_property" | "homestay";
export type ConsentStatus = "not_asked" | "requested" | "granted" | "not_required" | "unsure";
export type GenderSplit = "M" | "F" | "M+F";
export type ListingStatus = "pending_moderation" | "published" | "rejected" | "changes_requested" | "expired" | "removed" | "private";
export const LISTING_TYPES: ListingType[] = ["room","sublet","lease_transfer","studio","whole_property","homestay"];
export const TYPE_LABELS: Record<ListingType,string> = { room:"Room", sublet:"Sublet", lease_transfer:"Lease transfer", studio:"Studio", whole_property:"Whole property", homestay:"Homestay" };

export interface ListingInput {
  title: string; suburb: string; campusSlug?: string; type: ListingType;
  rentPerWeek: number; billsIncluded: boolean; estimatedBillsPerWeek?: number;
  bond?: number; availableFrom?: string; leaseWeeks?: number;
  bedrooms?: number; bathrooms?: number; housemates?: number;
  householdCount?: number; ageRange?: string; genderSplit?: GenderSplit;
  furnished?: boolean; ensuite?: boolean; description?: string;
  consentStatus: ConsentStatus; rightsStatus: RightsStatus;
  sourceUrl?: string; lastConfirmedAt: string;
  rightToListDeclared?: boolean; photoNames?: string[];
}
export interface ListingRecord extends ListingInput {
  id: string; status: ListingStatus; createdAt: string; expiresAt: string;
  riskFlags: string[]; duplicateOf?: string; illustrative?: boolean;
  ptMinutes?: number; ptMode?: string; distanceKm?: number; reportCount?: number;
  /** How ptMinutes was derived, e.g. fixture timetable estimate vs real GTFS. */
  ptBasis?: string; ptWalkMinutes?: number; ptWaitMinutes?: number; ptRideMinutes?: number;
  /** Accuracy labelling for staging observations (real-source vs illustrative). */
  sourceName?: string; sourceCheckedAt?: string;
  confidence?: "high" | "medium" | "low";
  observationKind?: "illustrative" | "public_source" | "direct" | "partner";
}
export type WantedStatus = "pending_moderation" | "published" | "rejected" | "changes_requested" | "expired" | "removed";
export interface WantedPost {
  id: string; campusSlug: string; suburbs: string[]; maxTrueCost: number;
  moveInBy?: string; leaseWeeks?: number; types: ListingType[]; notes?: string;
  householdPref?: string; createdAt: string; expiresAt: string; status: WantedStatus;
  reportCount?: number;
}

export function trueWeeklyCost(l: Pick<ListingInput,"rentPerWeek"|"billsIncluded"|"estimatedBillsPerWeek">): number {
  if (!Number.isFinite(l.rentPerWeek) || l.rentPerWeek < 0) throw new Error("rentPerWeek must be non-negative");
  const bills = l.billsIncluded ? 0 : Math.max(0, l.estimatedBillsPerWeek ?? 35);
  return Math.round((l.rentPerWeek + bills) * 100) / 100;
}
export function rankingScore(trueCost: number, ptMinutes: number): number {
  return Math.round((trueCost + 2 * Math.max(0, ptMinutes)) * 100) / 100;
}
export function freshnessScore(lastConfirmedAt: string, now = new Date()): number {
  const days = (now.getTime() - new Date(lastConfirmedAt).getTime()) / 86_400_000;
  if (!Number.isFinite(days) || days < 0) return 0;
  return Math.max(0, Math.round(100 * Math.exp(-days / 7)));
}
/** Phase 1 expiry: rooms/sublets reconfirm within 7 days, everything else 14. */
export function expiryDays(type: ListingType): number { return type === "room" || type === "sublet" ? 7 : 14; }
export function expiresAtFor(type: ListingType, fromIso: string): string {
  return new Date(new Date(fromIso).getTime() + expiryDays(type) * 86_400_000).toISOString();
}
export function isExpired(lastConfirmedAt: string, type: ListingType, now = new Date()): boolean {
  return now.getTime() > new Date(expiresAtFor(type, lastConfirmedAt)).getTime();
}
export function canPublish(rights: RightsStatus): boolean {
  return rights === "rights_holder_supplied" || rights === "partner_licensed";
}
export function assertCanPublish(rights: RightsStatus): void {
  if (!canPublish(rights)) throw new Error("private_capture listings can never be published automatically");
}
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// Obfuscated email: "name at gmail dot com", "name(at)gmail(dot)com".
const OBFUSCATED_EMAIL_RE = /\b[\w.+-]+\s*(?:\(at\)|\bat\b)\s*[\w-]+\s*(?:\(dot\)|\bdot\b|\.)\s*(?:com|net|org|edu|au|io)\b/gi;
// AU mobile (04xx xxx xxx, +61 4xx…), landline ((03) xxxx xxxx / 03 xxxx xxxx), 1300/1800.
const PHONE_RE = /(?:\+?61[\s-]?4\d{2}|04\d{2})[\s-]?\d{3}[\s-]?\d{3}\b|\(?0[2378]\)?[\s-]?\d{4}[\s-]?\d{4}\b|\b1[38]00[\s-]?\d{3}[\s-]?\d{3}\b/g;
export function containsContactDetails(text: string): boolean {
  return [EMAIL_RE, OBFUSCATED_EMAIL_RE, PHONE_RE].some(re => { re.lastIndex = 0; return re.test(text); });
}
export const CONTACT_SCRUB_PLACEHOLDER = "[contact details removed — use Perch relay]";
/**
 * Defence-in-depth scrub for text that is stored or shown (enquiry bodies,
 * report reasons, legacy wanted notes). Public submissions (listings, wanted)
 * are REJECTED when they contain contact details; scrubbing is the second
 * layer, not a licence to post them. Regex scrubbing is bypassable by
 * determined obfuscation, which is why moderation also holds wanted posts.
 */
export function scrubContactDetails(text: string): { text: string; scrubbed: boolean } {
  let scrubbed = false;
  let out = text;
  for (const re of [EMAIL_RE, OBFUSCATED_EMAIL_RE, PHONE_RE]) {
    re.lastIndex = 0;
    out = out.replace(re, () => { scrubbed = true; return CONTACT_SCRUB_PLACEHOLDER; });
  }
  return { text: out, scrubbed };
}

export interface RiskInput { rentPerWeek: number; suburbMedianRent?: number; consentStatus: ConsentStatus; duplicatePhoto?: boolean; paymentBeforeInspection?: boolean; description?: string; bond?: number; type?: ListingType; }
export function riskFlags(r: RiskInput): string[] {
  const flags: string[] = [];
  if (r.suburbMedianRent && r.rentPerWeek < r.suburbMedianRent * 0.55) flags.push("price_far_below_benchmark");
  // Discovery anchor: Clayton rooms cluster $250-$340; <$200 needs manual review.
  if (r.rentPerWeek < 120 || ((r.type === "room" || r.type === "sublet" || r.type === "lease_transfer" || r.type === "homestay") && r.rentPerWeek < 200)) flags.push("price_unusually_low");
  if (r.consentStatus === "unsure") flags.push("sublet_consent_unsure");
  if ((r.type === "sublet" || r.type === "lease_transfer") && r.consentStatus === "not_asked") flags.push("consent_not_asked");
  if (r.duplicatePhoto) flags.push("duplicate_photo");
  if (r.paymentBeforeInspection || /pay (?:bond|deposit).{0,30}(?:before|to secure|now)|transfer (?:bond|money) (?:first|now)|gift card|crypto/i.test(r.description ?? "")) flags.push("payment_before_inspection");
  if (r.description && containsContactDetails(r.description)) flags.push("contact_details_in_text");
  if (r.bond !== undefined && r.bond > r.rentPerWeek * 5) flags.push("bond_unusually_high");
  return flags;
}
export function validateListing(l: ListingInput): string[] {
  const errors: string[] = [];
  if (!l.title?.trim() || l.title.trim().length < 8) errors.push("title_too_short");
  if (!l.suburb?.trim()) errors.push("suburb_required");
  if (!LISTING_TYPES.includes(l.type)) errors.push("type_invalid");
  if (!(l.rentPerWeek > 0) || l.rentPerWeek > 3000) errors.push("rent_out_of_range");
  if (!l.billsIncluded && l.estimatedBillsPerWeek !== undefined && (l.estimatedBillsPerWeek < 0 || l.estimatedBillsPerWeek > 300)) errors.push("bills_estimate_out_of_range");
  if (l.bond !== undefined && (l.bond < 0 || l.bond > 20000)) errors.push("bond_out_of_range");
  if (!l.availableFrom || Number.isNaN(Date.parse(l.availableFrom))) errors.push("available_from_required");
  if (!l.leaseWeeks || l.leaseWeeks < 1 || l.leaseWeeks > 156) errors.push("lease_weeks_out_of_range");
  if (l.bedrooms !== undefined && (l.bedrooms < 0 || l.bedrooms > 12)) errors.push("bedrooms_out_of_range");
  if (l.bathrooms !== undefined && (l.bathrooms < 0 || l.bathrooms > 8)) errors.push("bathrooms_out_of_range");
  if (l.ageRange && !/^\d{2}\s*[–-]\s*\d{2}$/.test(l.ageRange)) errors.push("age_range_format");
  if (l.householdCount !== undefined && (l.householdCount < 0 || l.householdCount > 20)) errors.push("household_count_out_of_range");
  if (l.rightsStatus === "rights_holder_supplied" && !l.rightToListDeclared) errors.push("right_to_list_declaration_required");
  if (!["not_asked","requested","granted","not_required","unsure"].includes(l.consentStatus)) errors.push("consent_status_invalid");
  if (l.genderSplit !== undefined && !["M","F","M+F"].includes(l.genderSplit)) errors.push("gender_split_invalid");
  if ((l.title?.length ?? 0) > 120 || (l.suburb?.length ?? 0) > 60 || (l.description?.length ?? 0) > 4000) errors.push("text_too_long");
  if (l.sourceUrl && !/^https:\/\/[^\s]+$/i.test(l.sourceUrl)) errors.push("source_url_must_be_https");
  // Contact details are banned from every public text field, not just description.
  const publicText = [l.title, l.suburb, l.description, l.sourceUrl, ...(l.photoNames ?? [])].filter(Boolean).join(" ");
  if (containsContactDetails(publicText)) errors.push("contact_details_not_allowed_use_relay");
  return errors;
}
function norm(s: string): string { return s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(); }
export function duplicateScore(a: ListingInput, b: ListingInput): number {
  let score = 0;
  if (norm(a.suburb) === norm(b.suburb)) score += 0.3;
  if (a.type === b.type) score += 0.2;
  if (Math.abs(a.rentPerWeek - b.rentPerWeek) <= 5) score += 0.25;
  const aw = new Set(norm(a.title).split(" ").filter(w => w.length > 3));
  const bw = new Set(norm(b.title).split(" ").filter(w => w.length > 3));
  const overlap = [...aw].filter(w => bw.has(w)).length;
  if (aw.size && overlap / aw.size >= 0.6) score += 0.25;
  if ((a.photoNames ?? []).some(p => (b.photoNames ?? []).includes(p))) score += 0.3;
  return Math.min(1, Math.round(score * 100) / 100);
}
export function findDuplicate(candidate: ListingInput, existing: ListingRecord[]): { id: string; score: number } | undefined {
  let best: { id: string; score: number } | undefined;
  for (const e of existing) {
    if (e.status === "removed" || e.status === "rejected") continue;
    const score = duplicateScore(candidate, e);
    if (score >= 0.75 && (!best || score > best.score)) best = { id: e.id, score };
  }
  return best;
}
export interface SearchFilters {
  campusSlug?: string; suburb?: string; type?: ListingType | "any"; maxTrueCost?: number;
  availableBy?: string; minLeaseWeeks?: number; household?: string; includeIllustrative?: boolean;
  /** Private staging only: factual public-source observations with source links.
   *  Never set in production mode; proper rights methodology is pre-launch. */
  includeStagingObservations?: boolean;
  sort?: "value" | "cost" | "pt" | "freshest";
}
export function checkedDaysAgo(l: Pick<ListingRecord,"sourceCheckedAt"|"lastConfirmedAt">, now = new Date()): number {
  const t = new Date(l.sourceCheckedAt ?? l.lastConfirmedAt).getTime();
  return Number.isFinite(t) ? Math.max(0, Math.floor((now.getTime() - t) / 86_400_000)) : 999;
}
export function accuracyLabel(l: ListingRecord, now = new Date()): string {
  if (l.illustrative || l.observationKind === "illustrative") return "Illustrative — not a real listing";
  const days = checkedDaysAgo(l, now);
  const when = days === 0 ? "checked today" : days === 1 ? "checked yesterday" : `checked ${days} days ago`;
  const stale = days > 7 ? " · stale, recheck needed" : "";
  return `${l.sourceName ?? "Public source"} · ${when} · ${l.confidence ?? "medium"} confidence${stale}`;
}
export function searchListings(listings: ListingRecord[], f: SearchFilters, now = new Date()): ListingRecord[] {
  const q = (f.suburb ?? "").toLowerCase().trim();
  const out = listings.filter(l => {
    if (l.rightsStatus === "private_capture" &&
        !(f.includeStagingObservations && l.observationKind === "public_source" &&
          l.status === "published" && !isExpired(l.lastConfirmedAt, l.type, now))) return false;
    if (l.illustrative) { if (!f.includeIllustrative || l.status !== "published") return false; }
    else if (l.status !== "published" || isExpired(l.lastConfirmedAt, l.type, now)) return false;
    if (f.campusSlug && l.campusSlug && l.campusSlug !== f.campusSlug) return false;
    if (q && !l.suburb.toLowerCase().includes(q) && !l.title.toLowerCase().includes(q)) return false;
    if (f.type && f.type !== "any" && l.type !== f.type) return false;
    if (f.maxTrueCost && trueWeeklyCost(l) > f.maxTrueCost) return false;
    if (f.availableBy && l.availableFrom && l.availableFrom > f.availableBy) return false;
    if (f.minLeaseWeeks && (l.leaseWeeks ?? 0) < f.minLeaseWeeks) return false;
    if (f.household && f.household !== "any" && l.genderSplit !== f.household) return false;
    return true;
  });
  const pt = (l: ListingRecord) => l.ptMinutes ?? 45;
  switch (f.sort ?? "value") {
    case "cost": return out.sort((a,b) => trueWeeklyCost(a) - trueWeeklyCost(b));
    case "pt": return out.sort((a,b) => pt(a) - pt(b));
    case "freshest": return out.sort((a,b) => b.lastConfirmedAt.localeCompare(a.lastConfirmedAt));
    default: {
      // Stale observations sink: +$2/day beyond a week since checked.
      const stalePenalty = (l: ListingRecord) => Math.max(0, checkedDaysAgo(l, now) - 7) * 2;
      return out.sort((a,b) => (rankingScore(trueWeeklyCost(a), pt(a)) + stalePenalty(a)) -
        (rankingScore(trueWeeklyCost(b), pt(b)) + stalePenalty(b)));
    }
  }
}
export function validateWanted(w: Partial<WantedPost>): string[] {
  const e: string[] = [];
  if (!w.campusSlug || !/^[a-z0-9-]+$/.test(w.campusSlug)) e.push("campus_required");
  if (!w.maxTrueCost || w.maxTrueCost < 50 || w.maxTrueCost > 3000) e.push("budget_out_of_range");
  if (w.types && w.types.some(t => !LISTING_TYPES.includes(t))) e.push("type_invalid");
  if ((w.suburbs?.length ?? 0) > 8 || (w.suburbs ?? []).some(s => !s.trim() || s.length > 60)) e.push("suburbs_invalid");
  if (w.moveInBy && Number.isNaN(Date.parse(w.moveInBy))) e.push("move_in_by_invalid");
  if (w.leaseWeeks !== undefined && (w.leaseWeeks < 1 || w.leaseWeeks > 156)) e.push("lease_weeks_out_of_range");
  const publicText = [w.notes, w.householdPref, ...(w.suburbs ?? [])].filter(Boolean).join(" ");
  if (containsContactDetails(publicText)) e.push("contact_details_not_allowed_use_relay");
  if ((w.notes?.length ?? 0) > 1000 || (w.householdPref?.length ?? 0) > 200) e.push("text_too_long");
  return e;
}
/** Relay enquiry validation. The reply address is relay-only and never shown
 *  publicly; contact details inside the message body are scrubbed by the
 *  store before storage so the relay cannot be bypassed. */
export function validateEnquiry(message: string, replyTo: string): string[] {
  const e: string[] = [];
  if (message.trim().length < 10) e.push("message_too_short");
  if (message.length > 2000) e.push("message_too_long");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(replyTo.trim())) e.push("reply_email_required_for_relay");
  return e;
}
export function wantedMatches(w: WantedPost, listings: ListingRecord[], now = new Date()): ListingRecord[] {
  return searchListings(listings, { campusSlug: w.campusSlug, maxTrueCost: w.maxTrueCost, availableBy: w.moveInBy, minLeaseWeeks: w.leaseWeeks }, now)
    .filter(l => (!w.types.length || w.types.includes(l.type)) &&
      (!w.suburbs.length || w.suburbs.some(s => l.suburb.toLowerCase() === s.toLowerCase())));
}
export function toggleId(ids: string[], id: string, cap = Infinity): string[] {
  if (ids.includes(id)) return ids.filter(x => x !== id);
  return ids.length >= cap ? ids : [...ids, id];
}
export const COMPARE_CAP = 4;
export function rateLimitAllows(timestamps: number[], nowMs: number, limit: number, windowMs: number): boolean {
  return timestamps.filter(t => nowMs - t < windowMs).length < limit;
}
export function reconfirmTokenUsable(record: { expiresAt: string; usedAt?: string }, now = new Date()): boolean {
  return !record.usedAt && now.getTime() <= new Date(record.expiresAt).getTime();
}
