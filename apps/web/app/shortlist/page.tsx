"use client";
import { useEffect, useState } from "react";
import { TYPE_LABELS, trueWeeklyCost, type ListingRecord } from "@perch/core";
import ListingCard from "../ListingCard";
export default function ShortlistPage() {
  const [all, setAll] = useState<ListingRecord[]>([]);
  const [shortIds, setShortIds] = useState<string[]>([]); const [compareIds, setCompareIds] = useState<string[]>([]);
  useEffect(() => {
    try { setShortIds(JSON.parse(localStorage.getItem("perch-shortlist") ?? "[]"));
          setCompareIds(JSON.parse(localStorage.getItem("perch-compare") ?? "[]")); } catch { /* empty */ }
    fetch("/api/listings?illustrative=1").then(r=>r.json()).then(d=>setAll(d.listings ?? []));
  }, []);
  const short = all.filter(l => shortIds.includes(l.id));
  const compare = all.filter(l => compareIds.includes(l.id)).slice(0, 4);
  return (
    <section className="results">
      <h1>Shortlist &amp; compare</h1>
      <p className="muted">Saved on this device only in Phase 1 (localStorage). Accounts sync this later.</p>
      <h2>Shortlist ({short.length})</h2>
      <div className="grid">{short.map(l => <ListingCard key={l.id} listing={l} />)}</div>
      {short.length===0 && <p className="muted">Nothing shortlisted yet — tap ♡ Shortlist on any card in Search.</p>}
      <h2>Compare (up to 4)</h2>
      {compare.length===0 ? <p className="muted">Add places with Compare on a card.</p> : (
        <div className="tableWrap"><table className="compareTable"><thead><tr><th>Place</th><th>True cost</th><th>PT est.</th><th>Type</th><th>Available</th><th>Lease</th><th>Bond</th><th>Household</th></tr></thead>
        <tbody>{compare.map(l => <tr key={l.id}><td>{l.title} ({l.suburb}){l.illustrative ? " · illustrative" : ""}</td>
          <td>${trueWeeklyCost(l)}/wk</td><td>{l.ptMinutes ?? "—"} min</td><td>{TYPE_LABELS[l.type]}</td>
          <td>{l.availableFrom}</td><td>{l.leaseWeeks} wks</td><td>{l.bond ? `$${l.bond}` : "—"}</td>
          <td>{l.householdCount ?? "—"}{l.genderSplit ? ` · ${l.genderSplit}` : ""}</td></tr>)}</tbody></table></div>)}
    </section>
  );
}
