"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { ListingRecord } from "@perch/core";
import ListingCard from "../ListingCard";

function SearchInner() {
  const params = useSearchParams();
  const [f, setF] = useState({ campus: params.get("campus") ?? "monash-clayton", q: params.get("q") ?? "",
    type: params.get("type") ?? "any", max: params.get("max") ?? "", availableBy: "", minLease: "",
    household: "any", sort: "value", illustrative: false });
  const [results, setResults] = useState<ListingRecord[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v !== "" && v !== "any" && v !== false) p.set(k === "illustrative" ? "illustrative" : k, v === true ? "1" : String(v)); });
    fetch(`/api/listings?${p}`).then(r => r.json()).then(d => { setResults(d.listings ?? []); setLoaded(true); }).catch(() => setLoaded(true));
  }, [f]);
  const set = (k: string, v: string | boolean) => setF(prev => ({ ...prev, [k]: v }));
  return (
    <section className="results">
      <h1>{results.length} place{results.length === 1 ? "" : "s"} near Monash Clayton</h1>
      <p className="muted">Approved direct listings only, ranked by true weekly cost + PT estimate.
        PT times are estimates from a fixture timetable (walk + wait + ride), not live PTV data.
        Illustrative seed is quarantined and off unless you toggle it on (forced off in production mode).</p>
      <form className="filters" onSubmit={e => e.preventDefault()}>
        <label>Campus<select value={f.campus} onChange={e => set("campus", e.target.value)}>
          <option value="monash-clayton">Monash Clayton</option><option value="monash-caulfield">Monash Caulfield</option>
          <option value="unimelb-parkville">UniMelb Parkville</option><option value="rmit-city">RMIT City</option></select></label>
        <label>Suburb<input value={f.q} onChange={e => set("q", e.target.value)} placeholder="Clayton…" /></label>
        <label>Type<select value={f.type} onChange={e => set("type", e.target.value)}>
          <option value="any">Any type</option><option value="room">Room</option><option value="sublet">Sublet</option>
          <option value="lease_transfer">Lease transfer</option><option value="studio">Studio</option>
          <option value="whole_property">Whole property</option><option value="homestay">Homestay</option></select></label>
        <label>Max true cost/week<input type="number" value={f.max} onChange={e => set("max", e.target.value)} placeholder="300" /></label>
        <label>Available by<input type="date" value={f.availableBy} onChange={e => set("availableBy", e.target.value)} /></label>
        <label>Min lease (weeks)<input type="number" value={f.minLease} onChange={e => set("minLease", e.target.value)} /></label>
        <label>Household<select value={f.household} onChange={e => set("household", e.target.value)}>
          <option value="any">Any</option><option value="M+F">M+F</option><option value="F">F</option><option value="M">M</option></select></label>
        <label>Sort<select value={f.sort} onChange={e => set("sort", e.target.value)}>
          <option value="value">Best value (cost + PT)</option><option value="cost">Cheapest true cost</option>
          <option value="pt">Shortest PT</option><option value="freshest">Freshest</option></select></label>
        <label className="check"><input type="checkbox" checked={f.illustrative} onChange={e => set("illustrative", e.target.checked)} />
          Show illustrative seed (dev only)</label>
        <button type="button" onClick={() => setF({ campus:"monash-clayton", q:"", type:"any", max:"", availableBy:"", minLease:"", household:"any", sort:"value", illustrative:false })}>Clear all</button>
      </form>
      <div className="grid">{results.map(l => <ListingCard key={l.id} listing={l} />)}</div>
      {loaded && results.length === 0 && <p>No approved listings match yet. Post a room, add a room-wanted post, or toggle the illustrative seed to see the layout.</p>}
    </section>
  );
}
export default function SearchPage() { return <Suspense><SearchInner /></Suspense>; }
