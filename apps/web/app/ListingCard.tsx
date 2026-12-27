"use client";
import { useState, useSyncExternalStore } from "react";
import { TYPE_LABELS, accuracyLabel, freshnessScore, toggleId, trueWeeklyCost, COMPARE_CAP, type ListingRecord } from "@perch/core";
import ListingPhoto, { photoFor } from "./ListingPhoto";

// localStorage-backed id lists (shortlist/compare), shared across every card
// and page via useSyncExternalStore + a same-tab change event. Per-device
// only until accounts exist.
const EMPTY_IDS: string[] = [];
const storedCache = new Map<string, { raw: string; ids: string[] }>();
function readStoredIds(key: string): string[] {
  const raw = localStorage.getItem(key) ?? "[]";
  const cached = storedCache.get(key);
  if (cached && cached.raw === raw) return cached.ids;
  let ids: string[] = [];
  try { const parsed: unknown = JSON.parse(raw); if (Array.isArray(parsed)) ids = parsed.filter(x => typeof x === "string"); }
  catch { /* corrupted storage reads as empty */ }
  storedCache.set(key, { raw, ids });
  return ids;
}
export function useStoredIds(key: string) {
  const ids = useSyncExternalStore(
    onChange => {
      const handler = () => onChange();
      window.addEventListener("perch-stored-ids", handler);
      window.addEventListener("storage", handler);
      return () => {
        window.removeEventListener("perch-stored-ids", handler);
        window.removeEventListener("storage", handler);
      };
    },
    () => readStoredIds(key),
    () => EMPTY_IDS,
  );
  const toggle = (id: string, cap = Infinity) => {
    const next = toggleId(readStoredIds(key), id, cap);
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event("perch-stored-ids"));
  };
  const setIds = (next: string[]) => {
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event("perch-stored-ids"));
  };
  const clear = () => {
    localStorage.setItem(key, "[]");
    window.dispatchEvent(new Event("perch-stored-ids"));
  };
  return { ids, toggle, clear, setIds };
}

const Heart = ({ filled }: { filled: boolean }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"}
    stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M12 20.5C6 16.5 3 13.3 3 9.6 3 6.8 5.1 4.5 7.8 4.5c1.7 0 3.3.9 4.2 2.3.9-1.4 2.5-2.3 4.2-2.3 2.7 0 4.8 2.3 4.8 5.1 0 3.7-3 6.9-9 10.9Z"/></svg>
);
const Person = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/></svg>
);
const Clock = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
);
const Chevron = ({ open }: { open: boolean }) => (
  <svg className={open ? "chev open" : "chev"} width="18" height="18" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
);

export function cleanTitle(listing: ListingRecord) {
  const esc = listing.suburb.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return listing.title.replace(new RegExp(`^${esc}\\s*[—-]\\s*`, "i"), "");
}
export function subtitleFor(listing: ListingRecord) {
  const household = listing.householdCount ? `${listing.householdCount} housemates` : "Household not stated";
  const furnishing = listing.furnished === undefined ? "Furnishing not stated"
    : listing.furnished ? "Furnished" : "Unfurnished";
  return `${household} · ${furnishing}${listing.ensuite ? " · Ensuite" : ""}`;
}

export default function ListingCard({ listing }: { listing: ListingRecord }) {
  const [open, setOpen] = useState(false);
  const [sourceNote, setSourceNote] = useState(""); const [compareNote, setCompareNote] = useState("");
  const [msg, setMsg] = useState(""); const [reply, setReply] = useState(""); const [note, setNote] = useState("");
  const short = useStoredIds("perch-shortlist"); const compare = useStoredIds("perch-compare");
  const trueCost = trueWeeklyCost(listing);
  const seed = [...listing.suburb].reduce((a, c) => a + c.charCodeAt(0), 0);
  const post = async (path: string, body: unknown) => {
    const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    setNote(r.ok ? (d.note ?? "Sent via Perch relay (dev: stored locally, no email sent).") : `Could not send: ${(d.errors ?? []).join(", ")}`);
  };
  const viewSource = () => {
    if (listing.sourceUrl) { window.open(listing.sourceUrl, "_blank", "noopener"); return; }
    setSourceNote(listing.illustrative
      ? "Illustrative listing — in the live product this opens the original post. Nothing here is available to rent."
      : "Direct listing — there is no external post. Message the poster through the Perch relay above.");
  };
  return (
    <article className={open ? "card lifted" : "card"}
      onClick={e => {
        if ((e.target as HTMLElement).closest("button,a,input,textarea,select,label,details")) return;
        if (window.getSelection()?.toString()) return;
        setOpen(!open);
      }}
      onKeyDown={e => { if (e.key === "Escape") setOpen(false); }}>
      <div className="photo">
        <ListingPhoto seed={seed} suburb={listing.suburb} />
        {listing.illustrative && <span className="photoLabel">Illustrative listing — not live</span>}
        {listing.observationKind === "public_source" && <span className="photoLabel">Real source · {listing.sourceName} · photo illustrative</span>}
      </div>
      <div className="cardBody">
        <button type="button" className="cardToggle" onClick={() => setOpen(!open)} aria-expanded={open}>
          <h3>{cleanTitle(listing)}</h3>
          <span className="subtitle">{subtitleFor(listing)}</span>
        </button>
        <p className="price">${Math.round(trueCost)}<span className="perWeek">/week</span>{" "}
          <span>{listing.billsIncluded ? "incl. bills" : `incl. est. bills · rent $${listing.rentPerWeek} + ~$${listing.estimatedBillsPerWeek ?? 35}`}</span></p>
        <dl className="specTable">
          <div><dt>PT to campus</dt><dd>{listing.ptMinutes ?? "—"} min · {(listing.ptMode ?? "PT").replace(" (est.)", "")}</dd></div>
          <div><dt>Distance</dt><dd>{listing.distanceKm ?? "—"} km</dd></div>
          <div><dt>Bed / bath</dt><dd>{listing.bedrooms ?? "—"} bed · {listing.bathrooms ?? "—"} bath</dd></div>
          <div><dt>Available</dt><dd>{listing.availableFrom ?? "—"} · {listing.leaseWeeks ?? "—"} wks</dd></div>
        </dl>
        <p className="cardMeta">{TYPE_LABELS[listing.type]} · {listing.suburb}</p>
        <p className="cardMeta">{accuracyLabel(listing)}</p>
        {listing.riskFlags.length > 0 && (
          <p className="cardWarn">Risk flagged — inspect in person, never prepay.</p>)}
        <div className="cardFooter">
          <button type="button" className="heartBtn" onClick={() => short.toggle(listing.id)}
            aria-pressed={short.ids.includes(listing.id)}
            aria-label={short.ids.includes(listing.id) ? "Remove from shortlist" : "Save to shortlist"}>
            <Heart filled={short.ids.includes(listing.id)} /></button>
          <button type="button" className={compare.ids.includes(listing.id) ? "compareBtn active" : "compareBtn"}
            onClick={() => {
              if (!compare.ids.includes(listing.id) && compare.ids.length >= COMPARE_CAP) {
                setCompareNote(`Compare holds up to ${COMPARE_CAP} places — remove one first.`); return;
              }
              setCompareNote(""); compare.toggle(listing.id, COMPARE_CAP);
            }} aria-pressed={compare.ids.includes(listing.id)}>
            {compare.ids.includes(listing.id) ? "Comparing" : "Compare"}</button>
          <button type="button" className="chevWrap" aria-label={open ? "Collapse details" : "Expand details"} aria-expanded={open} onClick={() => setOpen(!open)}><Chevron open={open} /></button>
        </div>
        {compareNote && <p className="cardWarn" role="status">{compareNote}</p>}
        {open && (
          <div className="expanded">
            <p>{listing.description ?? "No description provided."}</p>
            {(listing.type === "room" || listing.type === "sublet") && listing.householdCount !== undefined && (
              <div className="household">
                <span><Person /> <strong aria-label={`${listing.householdCount} people living there`}>{listing.householdCount}</strong></span>
                {listing.ageRange && <span><Clock /> <strong>{listing.ageRange}</strong></span>}
                {listing.genderSplit && <strong>{listing.genderSplit}</strong>}
              </div>
            )}
            <dl className="specList">
              <div><dt>Bond</dt><dd>{listing.bond ? `$${listing.bond}` : "Not stated"}</dd></div>
              <div><dt>Distance</dt><dd>{listing.distanceKm ?? "—"} km to campus</dd></div>
              <div><dt>PT estimate</dt><dd>{listing.ptMinutes ?? "—"} min
                {listing.ptWalkMinutes !== undefined && <> (walk {listing.ptWalkMinutes} + wait {listing.ptWaitMinutes} + ride {listing.ptRideMinutes})</>}
                {" "}· fixture timetable, not live PTV data</dd></div>
              <div><dt>Consent</dt><dd>Sublet/transfer: {listing.consentStatus.replaceAll("_", " ")}</dd></div>
              <div><dt>Freshness</dt><dd>{freshnessScore(listing.lastConfirmedAt)}/100 · checked {listing.lastConfirmedAt.slice(0, 10)}</dd></div>
              <div><dt>Source</dt><dd>{listing.illustrative ? "Illustrative seed" : listing.observationKind === "public_source"
                ? `${listing.sourceName} · checked ${(listing.sourceCheckedAt ?? "").slice(0,10)} · ${listing.confidence} confidence · staging observation, verify on source before relying`
                : "Direct listing on Perch"}</dd></div>
            </dl>
            <p className="photoCredit">Photo: <a href={photoFor(seed).filePage} target="_blank"
              rel="noopener noreferrer">{photoFor(seed).credit}</a>. Illustrative suburb
              photography — not this property.</p>
            {listing.riskFlags.length > 0 && <p className="warn" role="alert">Risk flags: {listing.riskFlags.join(", ")}.
              Never pay bond or rent before inspecting and verifying identity and right to rent. Perch never takes payments.</p>}
            {!listing.illustrative && listing.observationKind !== "public_source" && (
              <div className="relayBox">
                <h4>Message via Perch relay</h4>
                <p className="muted">No public emails or phone numbers. Your reply address is used only for the relay.</p>
                <label>Your email<input type="email" value={reply} onChange={e => setReply(e.target.value)} /></label>
                <label>Message<textarea value={msg} onChange={e => setMsg(e.target.value)} rows={3} /></label>
                <button type="button" className="primaryBtn" onClick={() => post("/api/enquiries", { id: listing.id, message: msg, replyTo: reply })}>Send via relay</button>
                <button type="button" className="linkBtn" onClick={() => post("/api/report", { id: listing.id, reason: "reported from listing card" })}>Report this listing</button>
                {note && <p role="status">{note}</p>}
              </div>
            )}
            {sourceNote && <p className="sourceNote" role="status">{sourceNote}</p>}
          </div>
        )}
      </div>
      {open && <button type="button" className="viewSource" onClick={viewSource}>View source</button>}
    </article>
  );
}
