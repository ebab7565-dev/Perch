import { NextResponse } from "next/server";
import { parsePastedText } from "@perch/ingest";
import { confirmRightsHolder, saveCapture } from "../../../lib/store";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  const b = await req.json().catch(() => null);
  if (b?.action === "preview") return NextResponse.json(parsePastedText(String(b.text ?? "")));
  if (b?.action === "confirm_rights") {
    const r = confirmRightsHolder(String(b.id ?? ""), Boolean(b.declared));
    return NextResponse.json(r, { status: r.ok ? 200 : 422 });
  }
  if (b?.action === "save") {
    const r = saveCapture({ ...b.listing, lastConfirmedAt:new Date().toISOString() }, Boolean(b.attestedOwnText));
    return NextResponse.json(r, { status: r.ok ? 201 : 422 });
  }
  return NextResponse.json({ ok:false, errors:["unknown_action"] }, { status:400 });
}
