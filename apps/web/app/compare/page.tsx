"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { freshnessScore, trueWeeklyCost, type ListingRecord } from "@perch/core";
import { cleanTitle, subtitleFor, useStoredIds } from "../ListingCard";

export default function ComparePage() {
  const [all, setAll] = useState<ListingRecord[]>([]);
  const compare = useStoredIds("perch-compare");
  const short = useStoredIds("perch-shortlist");
  useEffect(() => {
    fetch("/api/listings?illustrative=1").then(r => r.json()).then(d => setAll(d.listings ?? []));
  }, []);
  const explicit = compare.ids.length > 0;
  const ids = explicit ? compare.ids : short.ids;
  const ordered = ids.map(id => all.find(l => l.id === id)).filter((l): l is ListingRecord => !!l);
  const places = ordered.slice(0, 4);
  const best = (fn: (l: ListingRecord) => number) =>
    places.length > 1 ? Math.min(...places.map(fn)) : undefined;
  const rows: [string, (l: ListingRecord) => string, ((l: ListingRecord) => number) | undefined][] = [
    ["Rent & bills", l => `$${l.rentPerWeek}/wk rent · ${l.billsIncluded ? "bills included" : `~$${l.estimatedBillsPerWeek ?? 35}/wk bills`}`, l => trueWeeklyCost(l)],
    ["PT to campus", l => `${l.ptMinutes ?? "—"} min by ${(l.ptMode ?? "PT").replace(" (est.)", "")}`, l => l.ptMinutes ?? 999],
    ["Distance", l => `${l.distanceKm ?? "—"} km`, l => l.distanceKm ?? 999],
    ["Value score", l => `$${trueWeeklyCost(l) + (l.ptMinutes ?? 45) * 2}`, l => trueWeeklyCost(l) + (l.ptMinutes ?? 45) * 2],
    ["Bed / bath", l => `${l.bedrooms ?? "—"} bed · ${l.bathrooms ?? "—"} bath · ${l.householdCount ? `${l.householdCount} housemates` : "own place"}`, undefined],
    ["Furnished / ensuite", l => `${l.furnished ? "Furnished" : "Unfurnished"}${l.ensuite ? " · ensuite" : ""}`, undefined],
    ["Available", l => `${l.availableFrom ?? "—"} · ${l.leaseWeeks ?? "—"} wks · bond ${l.bond ? `$${l.bond}` : "—"}`, undefined],
    ["Source", l => `${l.illustrative ? "Illustrative seed" : l.observationKind === "public_source" ? `${l.sourceName} · checked ${(l.sourceCheckedAt ?? "").slice(0,10)}` : "Direct listing"} · freshness ${freshnessScore(l.lastConfirmedAt)}/100`,
      l => -freshnessScore(l.lastConfirmedAt)],
  ];
  return (
    <section className="results">
      <div className="resultsHead">
        <div><h1 className="pageTitle">Compare</h1>
          <p className="muted">{places.length} place{places.length === 1 ? "" : "s"}{explicit ? "" : " from your shortlist"} · best figure in each row marked</p></div>
        <span className="headBtns">
          {explicit && <button type="button" onClick={() => compare.clear()}>Clear selection</button>}
          <Link className="headLink" href="/search">Browse places</Link>
        </span>
      </div>
      {places.length === 0 ? (
        <div className="emptyState"><h2>Nothing to compare yet.</h2>
          <p className="muted">Tap Compare on up to four places, or heart places into your shortlist first.</p>
          <Link className="primaryBtn" href="/search">Browse places</Link></div>
      ) : (
        <div className="compareGrid">{places.map(l => (
          <article key={l.id} className="compareCard">
            <button type="button" className="removeBtn" aria-label={`Remove ${l.suburb} from compare`}
              onClick={() => explicit ? compare.toggle(l.id) : compare.setIds(places.filter(x => x.id !== l.id).map(x => x.id))}>×</button>
            <h3>{cleanTitle(l)}</h3>
            <p className="subtitle">{l.suburb} · {subtitleFor(l)}{l.illustrative ? " · illustrative" : ""}</p>
            <p className="price">${trueWeeklyCost(l)}<span className="perWeek">/week</span>{" "}
              <span>{l.billsIncluded ? "incl. bills" : "incl. est. bills"}</span></p>
            {l.riskFlags.length > 0 && <p className="cardWarn">Risk flagged — inspect in person, never prepay.</p>}
            <dl className="specList">{rows.map(([label, fmt, score]) => {
              const isBest = score !== undefined && best(score) === score(l);
              return <div key={label}><dt>{label}</dt>
                <dd className={isBest ? "best" : ""}>{fmt(l)}{isBest && <span className="bestTag"> best</span>}</dd></div>;
            })}</dl>
          </article>))}
        </div>)}
      {ordered.length > 4 && <p className="muted">Showing first 4 of {ordered.length} saved places — remove one to see the next.</p>}
      <p className="muted small">Value score = true weekly cost + $2 per PT minute. PT times are fixture estimates, not live PTV data.</p>
    </section>
  );
}
