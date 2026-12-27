import { NextResponse } from "next/server";
import { listWanted, postWanted } from "../../../lib/store";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  return NextResponse.json({ wanted: listWanted(new URL(req.url).searchParams.get("campus") ?? undefined) });
}
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b) return NextResponse.json({ ok:false, errors:["body_required"] }, { status:400 });
  const r = postWanted(b, req.headers.get("x-forwarded-for") ?? "anon");
  return NextResponse.json(r, { status: r.ok ? 201 : 422 });
}
