import type { ListingRecord } from "@perch/core";
/**
 * Illustrative seed only. Quarantined: search excludes it unless the
 * illustrative toggle is explicitly on (off by default, and forced off when
 * PERCH_PRODUCTION_MODE=1). Never present as live inventory.
 */
const base = { campusSlug: "monash-clayton", consentStatus: "granted" as const,
  rightsStatus: "rights_holder_supplied" as const, rightToListDeclared: true,
  status: "published" as const, createdAt: "2026-12-27T00:00:00Z",
  lastConfirmedAt: "2026-12-27T00:00:00Z", expiresAt: "2027-01-10T00:00:00Z",
  riskFlags: [], illustrative: true };
export const seedListings: ListingRecord[] = [
  { ...base, id:"seed-clayton-room", title:"Room near Monash Clayton", suburb:"Clayton", type:"room", rentPerWeek:250, billsIncluded:false, estimatedBillsPerWeek:30, bond:1000, ptMinutes:12, ptMode:"601 bus (est.)", ptBasis:"estimate_fixture_timetable", distanceKm:2.1, bedrooms:4, bathrooms:2, availableFrom:"2027-02-01", leaseWeeks:26, householdCount:3, ageRange:"19–23", genderSplit:"M+F", description:"Illustrative seed listing for layout and ranking tests." },
  { ...base, id:"seed-huntingdale-sublet", title:"Exchange sublet near Huntingdale Station", suburb:"Huntingdale", type:"sublet", rentPerWeek:230, billsIncluded:true, estimatedBillsPerWeek:0, bond:920, ptMinutes:18, ptMode:"Train + 601 bus (est.)", ptBasis:"estimate_fixture_timetable", distanceKm:3.4, bedrooms:3, bathrooms:1, availableFrom:"2027-01-15", leaseWeeks:20, householdCount:2, ageRange:"20–24", genderSplit:"F", description:"Illustrative seed listing. Consent status would be shown on a real listing." },
  { ...base, id:"seed-oakleigh-transfer", title:"Lease transfer in Oakleigh", suburb:"Oakleigh", type:"lease_transfer", rentPerWeek:290, billsIncluded:false, estimatedBillsPerWeek:35, bond:1160, ptMinutes:25, ptMode:"900 bus (est.)", ptBasis:"estimate_fixture_timetable", distanceKm:5.2, bedrooms:3, bathrooms:2, availableFrom:"2027-03-01", leaseWeeks:52, householdCount:2, description:"Illustrative seed listing with no age/gender listed." },
];
