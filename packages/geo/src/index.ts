export interface CommuteEstimate { minutes: number; mode: string; nearestStop?: string; basis: "estimate_stop_distance_frequency" | "ptv_gtfs"; attribution?: string; }
/** Phase 0 estimate only, labelled as such. Phase 2 replaces with PTV GTFS
 *  (CC BY 4.0, attribution required) precomputed listing x campus. */
export function estimateCommute(distanceKm: number, servicesPerHour = 4): CommuteEstimate {
  const walk = 8, ride = distanceKm * 4, wait = servicesPerHour > 0 ? 30 / servicesPerHour : 20;
  return { minutes: Math.round(walk + ride + wait), mode: "public transport", basis: "estimate_stop_distance_frequency" };
}
export const PTV_ATTRIBUTION = "Public transport timetable data: PTV GTFS Schedule, CC BY 4.0 (when GTFS enrichment is enabled).";
