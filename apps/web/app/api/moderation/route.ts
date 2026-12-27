import { NextResponse } from "next/server";
import { moderate, moderationQueue } from "../../../lib/store";
export const dynamic = "force-dynamic";
// DEV ONLY: no auth in Phase 1 local loop. Production requires moderator role.
export async function GET() { return NextResponse.json(moderationQueue()); }
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (!b?.id || !b?.action) return NextResponse.json({ ok:false, errors:["id_and_action_required"] }, { status:400 });
  const r = moderate(b.id, b.action, "moderator-dev", b.reason);
  return NextResponse.json(r, { status: r.ok ? 200 : 422 });
}
