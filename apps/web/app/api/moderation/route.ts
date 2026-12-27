import { NextResponse } from "next/server";
import { devModerationAllowed, moderate, moderationQueue } from "../../../lib/store";
export const dynamic = "force-dynamic";
// DEV ONLY: no moderator auth in Phase 1. Off unless PERCH_ALLOW_DEV_MODERATION=1
// (local loop only) and always off with PERCH_PRODUCTION_MODE=1. Production
// requires a moderator role; never expose this route unauthenticated.
const denied = () => NextResponse.json(
  { ok: false, errors: ["dev_moderation_disabled_set_PERCH_ALLOW_DEV_MODERATION_for_local_loop"] },
  { status: 403 });
export async function GET() {
  if (!devModerationAllowed()) return denied();
  return NextResponse.json(moderationQueue());
}
export async function POST(req: Request) {
  if (!devModerationAllowed()) return denied();
  const b = await req.json().catch(() => null);
  if (!b?.id || !b?.action) return NextResponse.json({ ok:false, errors:["id_and_action_required"] }, { status:400 });
  const r = moderate(b.id, b.action, "moderator-dev", b.reason);
  return NextResponse.json(r, { status: r.ok ? 200 : 422 });
}
