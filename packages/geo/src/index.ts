/**
 * PT commute estimates, GTFS-ready.
 *
 * Phase 1 hardening: a GTFS-shaped interface (stops / routes / trips /
 * stop_times / frequencies) plus a clearly labelled FIXTURE timetable for the
 * Monash Clayton corridors. The fixture is hand-built from the discovery
 * report's route list and planning times — it is NOT PTV data and must never
 * be presented as such. When Eb approves the PTV GTFS download (CC BY 4.0,
 * attribution required), the same types/model load the real feed and
 * `basis` flips to "ptv_gtfs".
 *
 * Model: total = walk (capped) + wait (headway / 2, capped) + ride
 * (stop_times difference). Every estimate carries its basis and label so the
 * UI can say "estimate" honestly.
 */

export interface GtfsStop { stop_id: string; stop_name: string; stop_lat: number; stop_lon: number; }
export interface GtfsRoute { route_id: string; route_short_name: string; route_type: number; }
export interface GtfsTrip { trip_id: string; route_id: string; service_id: string; direction_id?: number; }
export interface GtfsStopTime {
  trip_id: string; stop_id: string; stop_sequence: number;
  arrival_time: string; departure_time: string; // GTFS "HH:MM:SS" (may exceed 24h)
}
export interface GtfsFrequency { trip_id: string; start_time: string; end_time: string; headway_secs: number; }
export interface GtfsDataset {
  stops: GtfsStop[]; routes: GtfsRoute[]; trips: GtfsTrip[];
  stopTimes: GtfsStopTime[]; frequencies: GtfsFrequency[];
  feedVersion: string;
  /** "fixture" = hand-built planning data, never real timetable data. */
  source: "fixture" | "ptv_gtfs";
}

export const PTV_ATTRIBUTION =
  "Public transport timetable data: Public Transport Victoria (PTV) GTFS Schedule, " +
  "licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).";
export const PT_ESTIMATE_LABEL =
  "PT time is an estimate from a fixture timetable (walk + wait + ride), not live PTV data.";

/** Walk component is capped: beyond ~1.7 km we flag low confidence instead of
 *  pretending a 40-minute walk is the plan. */
export const WALK_CAP_MINUTES = 20;
export const WAIT_CAP_MINUTES = 15;
const WALK_KMH = 5;

export interface CommuteEstimate {
  minutes: number; mode: string; nearestStop?: string;
  basis: "estimate_fixture_timetable" | "estimate_stop_distance_frequency" | "ptv_gtfs";
  attribution: string; label: string;
  walkMinutes: number; waitMinutes: number; rideMinutes: number;
  distanceKm?: number; routeShortName?: string; headwaySecs?: number;
  walkCapped?: boolean; confidence: "fixture" | "rough" | "gtfs";
}

export function gtfsTimeToMinutes(t: string): number {
  const [h = 0, m = 0, s = 0] = t.split(":").map(Number);
  return h * 60 + m + s / 60;
}
function minutesToGtfsTime(mins: number): string {
  const h = Math.floor(mins / 60), m = Math.floor(mins % 60), s = Math.round((mins % 1) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371, rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function nearestStop(
  lat: number, lng: number, dataset: GtfsDataset,
): { stop: GtfsStop; distanceKm: number } | undefined {
  let best: { stop: GtfsStop; distanceKm: number } | undefined;
  for (const stop of dataset.stops) {
    const distanceKm = haversineKm({ lat, lng }, { lat: stop.stop_lat, lng: stop.stop_lon });
    if (!best || distanceKm < best.distanceKm) best = { stop, distanceKm };
  }
  return best;
}

/** Ride minutes between two stops on one trip, from stop_times. */
export function rideMinutesBetween(
  dataset: GtfsDataset, tripId: string, fromStopId: string, toStopId: string,
): number | undefined {
  const times = dataset.stopTimes.filter(t => t.trip_id === tripId)
    .sort((a, b) => a.stop_sequence - b.stop_sequence);
  const from = times.find(t => t.stop_id === fromStopId);
  const to = times.find(t => t.stop_id === toStopId);
  if (!from || !to || to.stop_sequence <= from.stop_sequence) return undefined;
  return gtfsTimeToMinutes(to.arrival_time) - gtfsTimeToMinutes(from.departure_time);
}

/** Structural checks a real GTFS import must pass before it can be trusted. */
export function validateGtfsDataset(d: GtfsDataset): string[] {
  const errors: string[] = [];
  const stopIds = new Set(d.stops.map(s => s.stop_id));
  const routeIds = new Set(d.routes.map(r => r.route_id));
  const tripIds = new Set(d.trips.map(t => t.trip_id));
  if (!d.stops.length || !d.routes.length || !d.trips.length || !d.stopTimes.length)
    errors.push("gtfs_dataset_empty");
  if (stopIds.size !== d.stops.length) errors.push("gtfs_duplicate_stop_ids");
  for (const t of d.trips) if (!routeIds.has(t.route_id)) errors.push(`gtfs_trip_unknown_route:${t.trip_id}`);
  for (const st of d.stopTimes) {
    if (!tripIds.has(st.trip_id)) errors.push(`gtfs_stop_time_unknown_trip:${st.trip_id}`);
    if (!stopIds.has(st.stop_id)) errors.push(`gtfs_stop_time_unknown_stop:${st.stop_id}`);
  }
  for (const f of d.frequencies) {
    if (!tripIds.has(f.trip_id)) errors.push(`gtfs_frequency_unknown_trip:${f.trip_id}`);
    if (!(f.headway_secs > 0)) errors.push(`gtfs_frequency_bad_headway:${f.trip_id}`);
  }
  return [...new Set(errors)];
}

/**
 * Walk + wait + ride model.
 * wait = headway/2 (expected wait for a frequent service), capped.
 * walk = distance at 5 km/h, capped at WALK_CAP_MINUTES (flagged).
 */
export function estimateFromStop(input: {
  walkDistanceKm: number; headwaySecs?: number; rideMinutes: number;
  mode: string; nearestStop?: string; distanceKm?: number; routeShortName?: string;
  basis?: CommuteEstimate["basis"];
}): CommuteEstimate {
  const rawWalk = (Math.max(0, input.walkDistanceKm) / WALK_KMH) * 60;
  const walkMinutes = Math.min(rawWalk, WALK_CAP_MINUTES);
  const waitMinutes = input.headwaySecs && input.headwaySecs > 0
    ? Math.min(input.headwaySecs / 120, WAIT_CAP_MINUTES) // headway/2, in minutes
    : WAIT_CAP_MINUTES;
  const rideMinutes = Math.max(0, input.rideMinutes);
  const basis = input.basis ?? "estimate_fixture_timetable";
  return {
    minutes: Math.round(walkMinutes + waitMinutes + rideMinutes),
    mode: input.mode, nearestStop: input.nearestStop, basis,
    attribution: PTV_ATTRIBUTION,
    label: basis === "ptv_gtfs" ? "PT time from PTV GTFS timetable." : PT_ESTIMATE_LABEL,
    walkMinutes: Math.round(walkMinutes * 10) / 10,
    waitMinutes: Math.round(waitMinutes * 10) / 10,
    rideMinutes,
    distanceKm: input.distanceKm, routeShortName: input.routeShortName,
    headwaySecs: input.headwaySecs,
    walkCapped: rawWalk > WALK_CAP_MINUTES,
    confidence: basis === "ptv_gtfs" ? "gtfs" : basis === "estimate_fixture_timetable" ? "fixture" : "rough",
  };
}

/** Back-compat rough estimate from distance + frequency (no timetable). */
export function estimateCommute(distanceKm: number, servicesPerHour = 4): CommuteEstimate {
  const headwaySecs = servicesPerHour > 0 ? 3600 / servicesPerHour : undefined;
  return estimateFromStop({
    walkDistanceKm: 0.67, // ~8 min typical walk to stop
    headwaySecs, rideMinutes: Math.max(0, distanceKm) * 4,
    mode: "public transport (est.)", distanceKm,
    basis: "estimate_stop_distance_frequency",
  });
}

// ---------------------------------------------------------------------------
// Fixture timetable: Monash Clayton corridors.
// Hand-built planning fixture from the discovery report (routes 601/630/631/
// 703/733/737/742/800/900 + Pakenham/Cranbourne/Glen Waverley trains).
// Coordinates are approximate suburb/stop locations for distance sanity only.
// This is NOT PTV data. Replace wholesale with the real GTFS feed.
// ---------------------------------------------------------------------------
interface Corridor {
  suburb: string; stopId: string; stopName: string; lat: number; lng: number;
  routeShortName: string; routeType: number; mode: string;
  walkKm: number; rideMinutes: number; headwaySecs: number; distanceKm: number;
}
export const CAMPUS_STOP: GtfsStop = {
  stop_id: "fixture-monash-clayton-loop", stop_name: "Monash University Clayton (bus loop) [fixture]",
  stop_lat: -37.9105, stop_lon: 145.1347,
};
const CORRIDORS: Corridor[] = [
  { suburb: "Clayton", stopId: "fixture-clayton", stopName: "Clayton (Wellington Rd) [fixture]", lat: -37.915, lng: 145.121,
    routeShortName: "601", routeType: 3, mode: "601 bus (est.)", walkKm: 0.4, rideMinutes: 5, headwaySecs: 240, distanceKm: 2.1 },
  { suburb: "Notting Hill", stopId: "fixture-notting-hill", stopName: "Notting Hill [fixture]", lat: -37.898, lng: 145.128,
    routeShortName: "703", routeType: 3, mode: "703 bus (est.)", walkKm: 0.4, rideMinutes: 4, headwaySecs: 900, distanceKm: 2.8 },
  { suburb: "Huntingdale", stopId: "fixture-huntingdale-station", stopName: "Huntingdale Station [fixture]", lat: -37.906, lng: 145.102,
    routeShortName: "601", routeType: 3, mode: "Train + 601 bus (est.)", walkKm: 0.5, rideMinutes: 10, headwaySecs: 240, distanceKm: 3.4 },
  { suburb: "Mulgrave", stopId: "fixture-waverley-gardens", stopName: "Waverley Gardens [fixture]", lat: -37.926, lng: 145.165,
    routeShortName: "631", routeType: 3, mode: "631 bus (est.)", walkKm: 0.5, rideMinutes: 8, headwaySecs: 900, distanceKm: 3.8 },
  { suburb: "Mount Waverley", stopId: "fixture-mount-waverley", stopName: "Mount Waverley [fixture]", lat: -37.877, lng: 145.122,
    routeShortName: "733", routeType: 3, mode: "733 bus (est.)", walkKm: 0.5, rideMinutes: 9, headwaySecs: 900, distanceKm: 4.4 },
  { suburb: "Clayton South", stopId: "fixture-clayton-south", stopName: "Clayton South [fixture]", lat: -37.935, lng: 145.115,
    routeShortName: "631", routeType: 3, mode: "631 bus (est.)", walkKm: 0.5, rideMinutes: 10, headwaySecs: 900, distanceKm: 4.6 },
  { suburb: "Oakleigh", stopId: "fixture-oakleigh-station", stopName: "Oakleigh Station [fixture]", lat: -37.899, lng: 145.088,
    routeShortName: "900", routeType: 3, mode: "900 bus (est.)", walkKm: 0.5, rideMinutes: 11, headwaySecs: 900, distanceKm: 5.2 },
  { suburb: "Springvale", stopId: "fixture-springvale-station", stopName: "Springvale Station [fixture]", lat: -37.95, lng: 145.153,
    routeShortName: "Pakenham/Cranbourne", routeType: 2, mode: "Train + bus (est.)", walkKm: 0.5, rideMinutes: 15, headwaySecs: 600, distanceKm: 5.6 },
  { suburb: "Glen Waverley", stopId: "fixture-glen-waverley-station", stopName: "Glen Waverley Station [fixture]", lat: -37.879, lng: 145.163,
    routeShortName: "737", routeType: 3, mode: "737 bus (est.)", walkKm: 0.5, rideMinutes: 14, headwaySecs: 900, distanceKm: 6.0 },
  { suburb: "Carnegie", stopId: "fixture-carnegie-station", stopName: "Carnegie Station [fixture]", lat: -37.886, lng: 145.058,
    routeShortName: "900", routeType: 3, mode: "900 bus (est.)", walkKm: 0.5, rideMinutes: 18, headwaySecs: 900, distanceKm: 8.0 },
  { suburb: "Chadstone", stopId: "fixture-chadstone", stopName: "Chadstone [fixture]", lat: -37.886, lng: 145.083,
    routeShortName: "900", routeType: 3, mode: "900 bus (est.)", walkKm: 0.5, rideMinutes: 15, headwaySecs: 900, distanceKm: 6.8 },
  { suburb: "Oakleigh East", stopId: "fixture-oakleigh-east", stopName: "Oakleigh East [fixture]", lat: -37.908, lng: 145.108,
    routeShortName: "733", routeType: 3, mode: "733 bus (est.)", walkKm: 0.5, rideMinutes: 10, headwaySecs: 900, distanceKm: 4.2 },
  { suburb: "Springvale South", stopId: "fixture-springvale-south", stopName: "Springvale South [fixture]", lat: -37.975, lng: 145.145,
    routeShortName: "813", routeType: 3, mode: "Bus (est.)", walkKm: 0.5, rideMinutes: 20, headwaySecs: 1800, distanceKm: 7.5 },
  { suburb: "Caulfield North", stopId: "fixture-caulfield-north", stopName: "Caulfield North [fixture]", lat: -37.872, lng: 145.023,
    routeShortName: "900", routeType: 3, mode: "900 bus (est.)", walkKm: 0.5, rideMinutes: 24, headwaySecs: 900, distanceKm: 11.0 },
];

function buildFixtureDataset(): GtfsDataset {
  const stops: GtfsStop[] = [CAMPUS_STOP];
  const routes: GtfsRoute[] = [];
  const trips: GtfsTrip[] = [];
  const stopTimes: GtfsStopTime[] = [];
  const frequencies: GtfsFrequency[] = [];
  const seenRoutes = new Set<string>();
  for (const c of CORRIDORS) {
    stops.push({ stop_id: c.stopId, stop_name: c.stopName, stop_lat: c.lat, stop_lon: c.lng });
    const routeId = `fixture-route-${c.routeShortName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    if (!seenRoutes.has(routeId)) {
      seenRoutes.add(routeId);
      routes.push({ route_id: routeId, route_short_name: c.routeShortName, route_type: c.routeType });
    }
    const tripId = `fixture-trip-${c.stopId}`;
    trips.push({ trip_id: tripId, route_id: routeId, service_id: "fixture-weekday", direction_id: 0 });
    const depart = 8 * 60; // 08:00 fixture departure
    stopTimes.push(
      { trip_id: tripId, stop_id: c.stopId, stop_sequence: 1,
        arrival_time: minutesToGtfsTime(depart), departure_time: minutesToGtfsTime(depart) },
      { trip_id: tripId, stop_id: CAMPUS_STOP.stop_id, stop_sequence: 2,
        arrival_time: minutesToGtfsTime(depart + c.rideMinutes),
        departure_time: minutesToGtfsTime(depart + c.rideMinutes) },
    );
    frequencies.push({ trip_id: tripId, start_time: "07:00:00", end_time: "19:00:00", headway_secs: c.headwaySecs });
  }
  return {
    stops, routes, trips, stopTimes, frequencies,
    feedVersion: "fixture-clayton-corridors-2026-12-27-not-ptv-data",
    source: "fixture",
  };
}
export const FIXTURE_GTFS: GtfsDataset = buildFixtureDataset();
export const FIXTURE_SUBURBS: string[] = CORRIDORS.map(c => c.suburb);

/**
 * Estimate PT time from a suburb to Monash Clayton using the fixture
 * timetable. Unknown suburbs fall back to the rough distance/frequency model
 * with lower confidence — never a silently precise number.
 */
export function estimateForSuburb(suburb: string, campusSlug = "monash-clayton"): CommuteEstimate {
  const key = suburb.toLowerCase().trim();
  const corridor = campusSlug === "monash-clayton"
    ? CORRIDORS.find(c => c.suburb.toLowerCase() === key)
    : undefined;
  if (!corridor) {
    const rough = estimateCommute(10, 2);
    return { ...rough, mode: "PT (rough est.)", nearestStop: undefined };
  }
  const tripId = `fixture-trip-${corridor.stopId}`;
  const ride = rideMinutesBetween(FIXTURE_GTFS, tripId, corridor.stopId, CAMPUS_STOP.stop_id)
    ?? corridor.rideMinutes;
  const freq = FIXTURE_GTFS.frequencies.find(f => f.trip_id === tripId);
  const stop = FIXTURE_GTFS.stops.find(s => s.stop_id === corridor.stopId);
  return estimateFromStop({
    walkDistanceKm: corridor.walkKm,
    headwaySecs: freq?.headway_secs ?? corridor.headwaySecs,
    rideMinutes: ride,
    mode: corridor.mode,
    nearestStop: stop?.stop_name,
    distanceKm: corridor.distanceKm,
    routeShortName: corridor.routeShortName,
    basis: "estimate_fixture_timetable",
  });
}
