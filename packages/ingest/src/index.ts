import { validateListing, type ListingInput } from "@perch/core";
export function parseDirectForm(input: ListingInput): { ok: boolean; errors: string[]; listing?: ListingInput } {
  const errors = validateListing(input);
  return errors.length ? { ok:false, errors } : { ok:true, errors:[], listing:input };
}
/** Paste-text preview only. Extracts obvious facts; user must confirm before save.
 *  Result is private_capture by default and must never auto-publish. */
export function parsePastedText(text: string) {
  const rent = text.match(/\$\s?(\d{2,4})\s*(?:\/|per\s*)?(?:week|wk|pw)?/i);
  const suburb = text.match(/\b(Clayton|Huntingdale|Oakleigh|Springvale|Glen Waverley|Caulfield|Burwood|Parkville|Brunswick|Footscray)\b/i);
  return {
    rightsStatus: "private_capture" as const,
    preview: {
      rentPerWeek: rent ? Number(rent[1]) : undefined,
      suburb: suburb?.[1],
      billsIncluded: /bills included/i.test(text),
      furnished: /furnished/i.test(text),
    },
    warnings: ["preview_only_confirm_before_save", "private_capture_never_auto_publishes"],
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
/** REAXML is a documented stub in Phase 0. Partner-specific parsing only after signed terms. */
export function parseReaxml(xml: string): { ok: boolean; errors: string[] } {
  if (!/<propertyList|<rental/i.test(xml)) return { ok:false, errors:["not_reaxml"] };
  return { ok:false, errors:["reaxml_parser_not_implemented_phase_0"] };
}
