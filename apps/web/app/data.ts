export interface SeedListing {
  id: string; title: string; suburb: string; type: string; rent: number; billsIncluded: boolean;
  estimatedBills: number; ptMinutes: number; mode: string; distanceKm: number;
  bedrooms: number; bathrooms: number; available: string; leaseWeeks: number;
  householdCount?: number; ageRange?: string; genderSplit?: "M"|"F"|"M+F";
  note: string; illustrative: true;
}
/** Illustrative seed only. Quarantined from production; never present as live. */
export const seedListings: SeedListing[] = [
  { id:"seed-clayton-room", title:"Room near Monash Clayton", suburb:"Clayton", type:"Room", rent:250, billsIncluded:false, estimatedBills:30, ptMinutes:12, mode:"Bus", distanceKm:2.1, bedrooms:4, bathrooms:2, available:"1 Feb", leaseWeeks:26, householdCount:3, ageRange:"19–23", genderSplit:"M+F", note:"Illustrative seed listing for layout and ranking tests.", illustrative:true },
  { id:"seed-huntingdale-sublet", title:"Exchange sublet near Huntingdale Station", suburb:"Huntingdale", type:"Sublet", rent:230, billsIncluded:true, estimatedBills:0, ptMinutes:18, mode:"Train + bus", distanceKm:3.4, bedrooms:3, bathrooms:1, available:"15 Jan", leaseWeeks:20, householdCount:2, ageRange:"20–24", genderSplit:"F", note:"Illustrative seed listing. Consent status would be shown on a real listing.", illustrative:true },
  { id:"seed-oakleigh-transfer", title:"Lease transfer in Oakleigh", suburb:"Oakleigh", type:"Lease transfer", rent:290, billsIncluded:false, estimatedBills:35, ptMinutes:24, mode:"Bus", distanceKm:5.2, bedrooms:3, bathrooms:2, available:"1 Mar", leaseWeeks:52, householdCount:2, note:"Illustrative seed listing with no age/gender listed.", illustrative:true },
];
