"use client";
import { useCallback, useEffect, useState } from "react";
import { TYPE_LABELS, trueWeeklyCost, type ListingRecord } from "@perch/core";
interface Queue { pending: ListingRecord[]; audit: { id:string; at:string; actor:string; event:string; listingId?:string; detail?:string }[]; reports: { id:string; listingId:string; reason:string; at:string }[]; }
export default function ModeratePage() {
  const [q, setQ] = useState<Queue>({ pending: [], audit: [], reports: [] });
  const load = useCallback(() => { fetch("/api/moderation").then(r => r.json()).then(d => setQ(d.pending ? d : { pending: [], audit: [], reports: [] })); }, []);
  useEffect(load, [load]);
  const act = async (id: string, action: string) => {
    await fetch("/api/moderation", { method:"POST", headers:{ "content-type":"application/json" }, body: JSON.stringify({ id, action }) });
    load();
  };
  return (
    <section className="results">
      <h1>Moderation queue</h1>
      <p className="warn">Dev only — no moderator auth in Phase 1, so this queue is disabled unless the server runs locally with PERCH_ALLOW_DEV_MODERATION=1 (never in production). Production requires a moderator role, and bans/appeals stay human-owned.</p>
      {q.pending.length === 0 && <p>Queue is empty. Submit a listing via Post a listing.</p>}
      {q.pending.map(l => (
        <article key={l.id} className="previewBox">
          <h3>{l.title}</h3>
          <p>{TYPE_LABELS[l.type]} · {l.suburb} · ${trueWeeklyCost(l)}/week true cost · bond ${l.bond ?? "—"} ·
            consent {l.consentStatus} · rights {l.rightsStatus} · status {l.status} · reports {l.reportCount ?? 0}</p>
          <p>{l.description}</p>
          {l.riskFlags.length > 0 && <p className="warn">Risk flags: {l.riskFlags.join(", ")}{l.duplicateOf ? ` · possible duplicate of ${l.duplicateOf}` : ""}</p>}
          <p className="muted">Expires {l.expiresAt.slice(0,10)} unless reconfirmed (rooms/sublets 7 days, others 14).</p>
          <div className="cardActions">
            <button type="button" className="primaryBtn" onClick={() => act(l.id, "approve")}>Approve &amp; publish</button>
            <button type="button" onClick={() => act(l.id, "request_changes")}>Request changes</button>
            <button type="button" onClick={() => act(l.id, "reject")}>Reject</button>
            <button type="button" onClick={() => act(l.id, "remove")}>Remove</button>
          </div>
        </article>
      ))}
      <h2>Reports</h2>
      {q.reports.length === 0 ? <p className="muted">None.</p> : q.reports.map(r => <p key={r.id}>{r.at.slice(0,10)} · {r.listingId} · {r.reason}</p>)}
      <h2>Audit log</h2>
      {q.audit.map(a => <p key={a.id} className="muted">{a.at} · {a.actor} · {a.event}{a.detail ? ` · ${a.detail}` : ""}</p>)}
    </section>
  );
}
