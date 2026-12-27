import { NextResponse } from "next/server";
import { publicSearch, submitListing } from "../../../lib/store";
import { seedListings, stagingObservations } from "../../data";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const prod = process.env.PERCH_PRODUCTION_MODE === "1";
  const staging = process.env.PERCH_STAGING === "1";
  const listings = publicSearch({
    campusSlug: p.get("campus") ?? undefined, suburb: p.get("q") ?? undefined,
    type: (p.get("type") as never) ?? undefined,
    maxTrueCost: p.get("max") ? Number(p.get("max")) : undefined,
    availableBy: p.get("availableBy") ?? undefined,
    minLeaseWeeks: p.get("minLease") ? Number(p.get("minLease")) : undefined,
    household: p.get("household") ?? undefined,
    sort: (p.get("sort") as never) ?? undefined,
    includeIllustrative: !prod && p.get("illustrative") === "1",
    includeStagingObservations: !prod && staging,
  }, [...seedListings, ...stagingObservations]);
  return NextResponse.json({ listings, illustrativeIncluded: !prod && p.get("illustrative") === "1",
    stagingObservationsIncluded: !prod && staging,
    realSourceCount: listings.filter(l => l.observationKind === "public_source").length });
}
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body?.listing) return NextResponse.json({ ok:false, errors:["body_required"] }, { status:400 });
  const r = submitListing({ ...body.listing, rightsStatus:"rights_holder_supplied",
    lastConfirmedAt:new Date().toISOString() }, String(body.posterContact ?? ""), req.headers.get("x-forwarded-for") ?? "anon");
  return NextResponse.json(r, { status: r.ok ? 201 : 422 });
}
