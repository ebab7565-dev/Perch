/**
 * Phase 1 dev persistence. Repository interface with a local JSON-file
 * implementation (labelled dev-only) so the full loop runs without hosted
 * accounts. Production swaps in Postgres behind the same interface
 * (packages/db/migrations). Never use the file store for real users:
 * no auth, no encryption, single process.
 */
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  assertCanPublish, expiresAtFor, findDuplicate, isExpired, rateLimitAllows,
  reconfirmTokenUsable, riskFlags, searchListings, validateListing, validateWanted,
  wantedMatches, type ListingInput, type ListingRecord, type SearchFilters, type WantedPost,
} from "@perch/core";

export interface AuditEntry { id: string; at: string; actor: string; event: string; listingId?: string; detail?: string; }
export interface Enquiry { id: string; listingId: string; message: string; replyToRelay: string; at: string; status: "queued_dev_no_email_sent"; }
export interface Report { id: string; listingId: string; reason: string; at: string; }
interface TokenRecord { listingId: string; tokenHash: string; expiresAt: string; usedAt?: string; }
interface DbShape {
  listings: ListingRecord[]; wanted: WantedPost[]; audit: AuditEntry[];
  enquiries: Enquiry[]; reports: Report[]; tokens: TokenRecord[];
  posterContacts: Record<string, string>; rate: Record<string, number[]>;
}
const empty = (): DbShape => ({ listings: [], wanted: [], audit: [], enquiries: [], reports: [], tokens: [], posterContacts: {}, rate: {} });

export interface Repository { load(): DbShape; save(db: DbShape): void; }
export class MemoryRepository implements Repository {
  private db = empty();
  load(): DbShape { return structuredClone(this.db); }
  save(db: DbShape): void { this.db = structuredClone(db); }
}
export class FileRepository implements Repository {
  constructor(private path = process.env.PERCH_DEV_STORE ?? join(process.cwd(), ".perch-dev", "store.json")) {}
  load(): DbShape {
    if (!existsSync(this.path)) return empty();
    try { return { ...empty(), ...JSON.parse(readFileSync(this.path, "utf8")) }; } catch { return empty(); }
  }
  save(db: DbShape): void {
    mkdirSync(dirname(this.path), { recursive: true });
    writeFileSync(this.path, JSON.stringify(db, null, 2));
  }
}
let repo: Repository = new FileRepository();
/**
 * Moderation and rights-holder confirmation have no auth in Phase 1, so they
 * are OFF unless explicitly enabled for a local dev loop, and always off in
 * production mode. A public deploy must never expose them unauthenticated.
 */
export function devModerationAllowed(env: Record<string,string|undefined> = process.env): boolean {
  return env.PERCH_ALLOW_DEV_MODERATION === "1" && env.PERCH_PRODUCTION_MODE !== "1";
}
export function setRepository(r: Repository): void { repo = r; }

const SUBURB_PT: Record<string, { minutes: number; mode: string; km: number }> = {
  clayton: { minutes: 12, mode: "Bus (est.)", km: 2.1 }, huntingdale: { minutes: 18, mode: "Train + bus (est.)", km: 3.4 },
  oakleigh: { minutes: 24, mode: "Bus (est.)", km: 5.2 }, "glen waverley": { minutes: 28, mode: "Bus (est.)", km: 6.0 },
  springvale: { minutes: 26, mode: "Train + bus (est.)", km: 5.6 }, "mount waverley": { minutes: 22, mode: "Bus (est.)", km: 4.4 },
  mulgrave: { minutes: 20, mode: "Bus (est.)", km: 3.8 }, "notting hill": { minutes: 15, mode: "Bus (est.)", km: 2.8 },
};
function ptEstimate(suburb: string) {
  return SUBURB_PT[suburb.toLowerCase().trim()] ?? { minutes: 45, mode: "PT (est.)", km: 10 };
}
function audit(db: DbShape, actor: string, event: string, listingId?: string, detail?: string) {
  db.audit.push({ id: randomUUID(), at: new Date().toISOString(), actor, event, listingId, detail });
}
export function checkRate(db: DbShape, key: string, limit = 10, windowMs = 3_600_000): boolean {
  const now = Date.now();
  const stamps = (db.rate[key] ?? []).filter(t => now - t < windowMs);
  if (!rateLimitAllows(stamps, now, limit, windowMs)) { db.rate[key] = stamps; return false; }
  db.rate[key] = [...stamps, now];
  return true;
}

export interface SubmitResult { ok: boolean; errors: string[]; listing?: ListingRecord; reconfirmToken?: string; }
export function submitListing(input: ListingInput, posterContact: string, rateKey = "anon"): SubmitResult {
  const db = repo.load();
  if (!checkRate(db, `submit:${rateKey}`)) { repo.save(db); return { ok: false, errors: ["rate_limited_try_later"] }; }
  const errors = validateListing(input);
  if (!posterContact.includes("@")) errors.push("poster_contact_email_required_for_relay");
  if (errors.length) { repo.save(db); return { ok: false, errors }; }
  const now = new Date().toISOString();
  const dup = findDuplicate(input, db.listings);
  const flags = riskFlags({ ...input, duplicatePhoto: Boolean(dup && (input.photoNames ?? []).length) });
  if (dup) flags.push("possible_duplicate");
  const pt = ptEstimate(input.suburb);
  const listing: ListingRecord = {
    ...input, id: randomUUID(), status: "pending_moderation", createdAt: now,
    lastConfirmedAt: now, expiresAt: expiresAtFor(input.type, now), riskFlags: flags,
    duplicateOf: dup?.id, ptMinutes: pt.minutes, ptMode: pt.mode, distanceKm: pt.km, reportCount: 0,
    illustrative: false, // never trust a client-supplied seed flag
  };
  db.listings.push(listing);
  db.posterContacts[listing.id] = posterContact; // server-side only; never returned publicly
  const token = randomUUID();
  db.tokens.push({ listingId: listing.id, tokenHash: createHash("sha256").update(token).digest("hex"),
    expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString() });
  audit(db, "poster", "listing_submitted", listing.id, flags.join(",") || undefined);
  repo.save(db);
  return { ok: true, errors: [], listing, reconfirmToken: token };
}

/** Consented relay / private capture. Always private_capture; publish is impossible here. */
export function saveCapture(input: ListingInput, attestedOwnText: boolean, rateKey = "anon"): SubmitResult {
  if (!attestedOwnText) return { ok: false, errors: ["rights_attestation_required"] };
  const db = repo.load();
  if (!checkRate(db, `capture:${rateKey}`)) { repo.save(db); return { ok: false, errors: ["rate_limited_try_later"] }; }
  const errors = validateListing({ ...input, rightsStatus: "private_capture" });
  if (errors.length) { repo.save(db); return { ok: false, errors }; }
  const now = new Date().toISOString();
  const listing: ListingRecord = { ...input, rightsStatus: "private_capture", id: randomUUID(),
    status: "private", createdAt: now, lastConfirmedAt: now, expiresAt: expiresAtFor(input.type, now),
    riskFlags: [], illustrative: false, reportCount: 0 };
  db.listings.push(listing);
  audit(db, "student", "private_capture_saved", listing.id);
  repo.save(db);
  return { ok: true, errors: [], listing };
}
/** Only the rights holder confirming turns a capture into a submittable listing. */
export function confirmRightsHolder(listingId: string, declared: boolean): SubmitResult {
  const db = repo.load();
  const l = db.listings.find(x => x.id === listingId);
  if (!l) return { ok: false, errors: ["not_found"] };
  if (!declared) return { ok: false, errors: ["right_to_list_declaration_required"] };
  // Only a private capture can be confirmed. Without this guard anyone who
  // knows a public listing id could demote/resurrect it via confirm_rights.
  if (l.status !== "private" || l.rightsStatus !== "private_capture")
    return { ok: false, errors: ["not_a_private_capture"] };
  const errors = validateListing({ ...l, rightsStatus: "rights_holder_supplied", rightToListDeclared: true });
  if (errors.length) return { ok: false, errors };
  const pt = ptEstimate(l.suburb);
  l.riskFlags = riskFlags(l); l.ptMinutes = pt.minutes; l.ptMode = pt.mode; l.distanceKm = pt.km;
  l.rightsStatus = "rights_holder_supplied"; l.rightToListDeclared = true; l.status = "pending_moderation";
  audit(db, "rights_holder", "capture_confirmed_for_moderation", l.id);
  repo.save(db);
  return { ok: true, errors: [], listing: l };
}

export type ModerationAction = "approve" | "reject" | "request_changes" | "remove";
export function moderate(listingId: string, action: ModerationAction, actor = "moderator-dev", reason?: string): SubmitResult {
  const db = repo.load();
  const l = db.listings.find(x => x.id === listingId);
  if (!l) return { ok: false, errors: ["not_found"] };
  if (action === "approve") {
    if (l.status !== "pending_moderation" && l.status !== "changes_requested")
      return { ok: false, errors: ["not_in_moderation_queue"] };
    try { assertCanPublish(l.rightsStatus); } catch (e) { return { ok: false, errors: [(e as Error).message] }; }
    const errors = validateListing(l);
    if (errors.length) return { ok: false, errors };
    l.status = "published"; l.reportCount = 0; l.lastConfirmedAt = new Date().toISOString();
    l.expiresAt = expiresAtFor(l.type, l.lastConfirmedAt);
  } else if (action === "reject" || action === "request_changes") {
    if (l.status !== "pending_moderation" && l.status !== "changes_requested")
      return { ok: false, errors: ["not_in_moderation_queue"] };
    l.status = action === "reject" ? "rejected" : "changes_requested";
  } else if (action === "remove") l.status = "removed";
  else return { ok: false, errors: ["action_invalid"] };
  audit(db, actor, `moderation_${action}`, l.id, reason);
  repo.save(db);
  return { ok: true, errors: [], listing: l };
}
export function moderationQueue(): { pending: ListingRecord[]; audit: AuditEntry[]; reports: Report[] } {
  const db = repo.load();
  return { pending: db.listings.filter(l => l.status === "pending_moderation" || l.status === "changes_requested"),
    audit: [...db.audit].reverse().slice(0, 100), reports: db.reports };
}
export function publicSearch(filters: SearchFilters, illustrative: ListingRecord[] = []): ListingRecord[] {
  const db = repo.load();
  const all = filters.includeIllustrative ? [...db.listings, ...illustrative] : db.listings;
  // Allowlist the public payload: no poster contact (stored separately),
  // duplicate/report internals, photo names or rights bookkeeping.
  return searchListings(all, filters).map(l => ({
    id: l.id, title: l.title, suburb: l.suburb, campusSlug: l.campusSlug, type: l.type,
    rentPerWeek: l.rentPerWeek, billsIncluded: l.billsIncluded,
    estimatedBillsPerWeek: l.estimatedBillsPerWeek, bond: l.bond,
    availableFrom: l.availableFrom, leaseWeeks: l.leaseWeeks, bedrooms: l.bedrooms,
    bathrooms: l.bathrooms, housemates: l.housemates, householdCount: l.householdCount,
    ageRange: l.ageRange, genderSplit: l.genderSplit, furnished: l.furnished,
    ensuite: l.ensuite, description: l.description, consentStatus: l.consentStatus,
    sourceUrl: l.sourceUrl, lastConfirmedAt: l.lastConfirmedAt, status: l.status,
    createdAt: l.createdAt, expiresAt: l.expiresAt, riskFlags: l.riskFlags,
    illustrative: l.illustrative, ptMinutes: l.ptMinutes, ptMode: l.ptMode,
    distanceKm: l.distanceKm,
  } as ListingRecord));
}
export function reportListing(listingId: string, reason: string, rateKey = "anon"): { ok: boolean; errors: string[] } {
  const db = repo.load();
  if (!checkRate(db, `report:${rateKey}`)) { repo.save(db); return { ok: false, errors: ["rate_limited_try_later"] }; }
  const l = db.listings.find(x => x.id === listingId);
  if (!l || l.status !== "published") { repo.save(db); return { ok: false, errors: ["not_found"] }; }
  db.reports.push({ id: randomUUID(), listingId, reason: reason.slice(0, 500), at: new Date().toISOString() });
  l.reportCount = (l.reportCount ?? 0) + 1;
  if (l.reportCount >= 3 && l.status === "published") l.status = "pending_moderation"; // demote pending review
  audit(db, "student", "listing_reported", listingId, reason.slice(0, 200));
  repo.save(db);
  return { ok: true, errors: [] };
}
export function reconfirm(listingId: string, token: string): SubmitResult {
  const db = repo.load();
  const hash = createHash("sha256").update(token).digest("hex");
  const rec = db.tokens.find(t => t.listingId === listingId && t.tokenHash === hash);
  const l = db.listings.find(x => x.id === listingId);
  if (!rec || !l || !reconfirmTokenUsable(rec) ||
      !["published","expired","pending_moderation","changes_requested"].includes(l.status))
    return { ok: false, errors: ["token_invalid_or_expired"] };
  rec.usedAt = new Date().toISOString();
  l.lastConfirmedAt = new Date().toISOString();
  l.expiresAt = expiresAtFor(l.type, l.lastConfirmedAt);
  if (l.status === "expired") l.status = "published";
  const next = randomUUID();
  db.tokens.push({ listingId, tokenHash: createHash("sha256").update(next).digest("hex"),
    expiresAt: new Date(Date.now() + 30 * 86_400_000).toISOString() });
  audit(db, "poster", "listing_reconfirmed", listingId);
  repo.save(db);
  return { ok: true, errors: [], listing: l, reconfirmToken: next };
}
export function expireStale(now = new Date()): number {
  const db = repo.load(); let n = 0;
  for (const l of db.listings) if (l.status === "published" && isExpired(l.lastConfirmedAt, l.type, now)) {
    l.status = "expired"; n++; audit(db, "system", "listing_expired", l.id);
  }
  for (const w of db.wanted) if (w.status === "published" && now.getTime() > new Date(w.expiresAt).getTime()) w.status = "expired";
  repo.save(db); return n;
}
/** Relay enquiry: stored for the poster, no email sent in dev, no contact details exposed. */
export function sendEnquiry(listingId: string, message: string, replyTo: string, rateKey = "anon"): { ok: boolean; errors: string[] } {
  const db = repo.load();
  if (!checkRate(db, `enquiry:${rateKey}`, 20)) { repo.save(db); return { ok: false, errors: ["rate_limited_try_later"] }; }
  const l = db.listings.find(x => x.id === listingId);
  if (!l || l.status !== "published") return { ok: false, errors: ["listing_not_available"] };
  if (message.trim().length < 10) return { ok: false, errors: ["message_too_short"] };
  if (!replyTo.includes("@")) return { ok: false, errors: ["reply_email_required_for_relay"] };
  db.enquiries.push({ id: randomUUID(), listingId, message: message.slice(0, 2000), replyToRelay: replyTo,
    at: new Date().toISOString(), status: "queued_dev_no_email_sent" });
  audit(db, "student", "enquiry_relayed_dev", listingId);
  repo.save(db);
  return { ok: true, errors: [] };
}
export function postWanted(input: Omit<WantedPost, "id"|"createdAt"|"expiresAt"|"status">, rateKey = "anon"): { ok: boolean; errors: string[]; wanted?: WantedPost } {
  const errors = validateWanted(input);
  if (errors.length) return { ok: false, errors };
  const db = repo.load();
  if (!checkRate(db, `wanted:${rateKey}`)) { repo.save(db); return { ok: false, errors: ["rate_limited_try_later"] }; }
  const now = new Date();
  const wanted: WantedPost = { ...input, id: randomUUID(), createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 14 * 86_400_000).toISOString(), status: "published" };
  db.wanted.push(wanted);
  audit(db, "student", "wanted_posted", wanted.id);
  repo.save(db);
  return { ok: true, errors: [], wanted };
}
export function listWanted(campusSlug?: string): (WantedPost & { matchCount: number })[] {
  expireStale();
  const db = repo.load();
  return db.wanted.filter(w => w.status === "published" && (!campusSlug || w.campusSlug === campusSlug))
    .map(w => ({ ...w, matchCount: wantedMatches(w, db.listings).length }));
}
export function _resetForTests(): void { repo.save(empty()); }
