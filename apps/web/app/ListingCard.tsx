"use client";
import { useEffect, useState } from "react";
import { TYPE_LABELS, freshnessScore, toggleId, trueWeeklyCost, COMPARE_CAP, type ListingRecord } from "@perch/core";

export function useStoredIds(key: string) {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => { try { setIds(JSON.parse(localStorage.getItem(key) ?? "[]")); } catch { /* empty */ } }, [key]);
  const toggle = (id: string, cap = Infinity) => {
    setIds(prev => { const next = toggleId(prev, id, cap); localStorage.setItem(key, JSON.stringify(next)); return next; });
  };
  return { ids, toggle };
}

export default function ListingCard({ listing }: { listing: ListingRecord }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState(""); const [reply, setReply] = useState(""); const [note, setNote] = useState("");
  const short = useStoredIds("perch-shortlist"); const compare = useStoredIds("perch-compare");
  const trueCost = trueWeeklyCost(listing);
  const post = async (path: string, body: unknown) => {
    const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    setNote(r.ok ? "Sent via Perch relay (dev: stored locally, no email sent)." : `Could not send: ${(d.errors ?? []).join(", ")}`);
  };
  return (
    <article className={open ? "card lifted" : "card"} aria-expanded={open}>
      <div className="photo" role="img" aria-label={`Photo placeholder for ${listing.suburb} — no photo stored in Phase 1 dev`}>
        <span>{listing.suburb}</span>
        {listing.illustrative && <span className="badge">Illustrative seed — not live</span>}
      </div>
      <div className="cardBody">
        <button type="button" className="cardToggle" onClick={() => setOpen(!open)} aria-expanded={open}>
          <h3>{listing.title}</h3>
          <p className="price">${trueCost}/week <span>{listing.billsIncluded ? "incl. bills" : `rent $${listing.rentPerWeek} + est. bills $${listing.estimatedBillsPerWeek ?? 35}`}</span></p>
          <span className="specs">
            <span>{listing.ptMinutes ?? "—"} min · {listing.ptMode ?? "PT est."}</span><span>{listing.distanceKm ?? "—"} km</span>
            <span>{listing.bedrooms ?? "—"} bed · {listing.bathrooms ?? "—"} bath</span>
            <span>From {listing.availableFrom ?? "—"} · {listing.leaseWeeks ?? "—"} wks</span>
          </span>
          <span className="muted">{TYPE_LABELS[listing.type]} · {listing.suburb} · freshness {freshnessScore(listing.lastConfirmedAt)} · {open ? "tap to close" : "tap for details"}</span>
        </button>
        <div className="cardActions">
          <button type="button" onClick={() => short.toggle(listing.id)} aria-pressed={short.ids.includes(listing.id)}>
            {short.ids.includes(listing.id) ? "♥ Shortlisted" : "♡ Shortlist"}</button>
          <button type="button" onClick={() => compare.toggle(listing.id, COMPARE_CAP)} aria-pressed={compare.ids.includes(listing.id)}>
            {compare.ids.includes(listing.id) ? "In compare" : `Compare (max ${COMPARE_CAP})`}</button>
        </div>
        {open && (
          <div className="expanded">
            <p>{listing.description ?? "No description provided."}</p>
            <p className="muted">Bond {listing.bond ? `$${listing.bond}` : "not stated"} · Sublet/transfer consent: {listing.consentStatus.replaceAll("_", " ")} ·
              {listing.furnished ? " Furnished." : ""}{listing.ensuite ? " Ensuite." : ""} PT time is an estimate, not live PTV data.</p>
            {listing.riskFlags.length > 0 && <p className="warn" role="alert">Risk flags: {listing.riskFlags.join(", ")}. Never pay bond or rent before inspecting and verifying identity and right to rent. Perch never takes payments.</p>}
            {listing.householdCount !== undefined && (
              <div className="household" aria-label="Household">
                <span aria-label={`${listing.householdCount} people living there`}>👤 {listing.householdCount}</span>
                {listing.ageRange && <span>◷ {listing.ageRange}</span>}
                {listing.genderSplit && <span>{listing.genderSplit}</span>}
              </div>
            )}
            {!listing.illustrative && (
              <div className="relayBox" onClick={e => e.stopPropagation()}>
                <h4>Message via Perch relay</h4>
                <p className="muted">No public emails or phone numbers. Your reply address is used only for the relay.</p>
                <label>Your email<input type="email" value={reply} onChange={e => setReply(e.target.value)} /></label>
                <label>Message<textarea value={msg} onChange={e => setMsg(e.target.value)} rows={3} /></label>
                <button type="button" className="viewSource" onClick={() => post("/api/enquiries", { id: listing.id, message: msg, replyTo: reply })}>Send via relay</button>
                <button type="button" className="linkBtn" onClick={() => post("/api/report", { id: listing.id, reason: "reported from listing card" })}>Report this listing</button>
                {note && <p role="status">{note}</p>}
              </div>
            )}
            <button type="button" className="viewSource" onClick={e => e.stopPropagation()}>
              {listing.illustrative ? "View source (illustrative seed — no original posting)"
                : listing.sourceUrl ? "View source" : "Direct listing on Perch — no external source"}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
