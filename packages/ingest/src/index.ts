import { containsContactDetails, validateListing, type ListingInput } from "@perch/core";
export function parseDirectForm(input: ListingInput): { ok: boolean; errors: string[]; listing?: ListingInput } {
  const errors = validateListing(input);
  return errors.length ? { ok:false, errors } : { ok:true, errors:[], listing:input };
}
/**
 * Consented relay / private capture preview. The user pastes their OWN text or a
 * link for their own comparison, or cross-posts with rights attestation.
 * Result is private_capture by default and must never auto-publish; only a
 * rights-holder confirmation moves it to moderation. No scraping is involved:
 * nothing is fetched from the link.
 */
export function parsePastedText(text: string) {
  const rent = text.match(/\$\s?(\d{2,4})\s*(?:\/|per\s*)?(?:week|wk|pw)?/i);
  const suburb = text.match(/\b(Clayton|Huntingdale|Oakleigh|Springvale|Glen Waverley|Mount Waverley|Mulgrave|Notting Hill|Caulfield|Burwood|Parkville|Brunswick|Footscray)\b/i);
  const url = text.match(/https?:\/\/[^\s)]+/i);
  const bond = text.match(/bond[^$\d]{0,12}\$?\s?(\d{3,5})/i);
  const warnings = ["preview_only_confirm_before_save", "private_capture_never_auto_publishes"];
  if (containsContactDetails(text)) warnings.push("contact_details_detected_will_be_stripped_use_relay");
  if (/pay (?:bond|deposit).{0,30}(?:before|to secure|now)/i.test(text)) warnings.push("possible_payment_before_inspection_scam_pattern");
  return {
    rightsStatus: "private_capture" as const,
    preview: {
      title: text.split(/\r?\n/).map(s => s.trim()).find(s => s.length >= 8)?.slice(0, 90),
      rentPerWeek: rent ? Number(rent[1]) : undefined,
      bond: bond ? Number(bond[1]) : undefined,
      suburb: suburb?.[1],
      billsIncluded: /bills included/i.test(text),
      furnished: /furnished/i.test(text),
      type: /sublet/i.test(text) ? "sublet" as const : /lease transfer|transfer.*lease/i.test(text) ? "lease_transfer" as const : "room" as const,
      sourceUrl: url?.[0],
    },
    warnings,
  };
}
export function parseCsv(text: string): Record<string,string>[] {
  const [header, ...rows] = text.trim().split(/\r?\n/);
  if (!header) return [];
  const cols = header.split(",").map(c => c.trim());
  return rows.filter(Boolean).map(row => {
    const vals = row.split(",").map(v => v.trim());
    return Object.fromEntries(cols.map((c,i) => [c, vals[i] ?? ""]));
  });
}
/** REAXML is a documented stub. Partner-specific parsing only after signed terms. */
export function parseReaxml(xml: string): { ok: boolean; errors: string[] } {
  if (!/<propertyList|<rental/i.test(xml)) return { ok:false, errors:["not_reaxml"] };
  return { ok:false, errors:["reaxml_parser_not_implemented"] };
}
