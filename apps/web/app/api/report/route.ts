import { NextResponse } from "next/server";
import { reportListing } from "../../../lib/store";
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  const r = reportListing(String(b?.id ?? ""), String(b?.reason ?? "reported"), req.headers.get("x-forwarded-for") ?? "anon");
  return NextResponse.json(r, { status: r.ok ? 200 : 422 });
}
