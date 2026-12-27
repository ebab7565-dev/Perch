"use client";
import { useState } from "react";
import { rankingScore, trueWeeklyCost } from "@perch/core";
import type { SeedListing } from "./data";
export default function ListingCard({ listing }: { listing: SeedListing }) {
  const [open, setOpen] = useState(false);
  const trueCost = trueWeeklyCost({ rentPerWeek: listing.rent, billsIncluded: listing.billsIncluded, estimatedBillsPerWeek: listing.estimatedBills });
  return (
    <article className={open ? "card lifted" : "card"} onClick={() => setOpen(!open)} aria-expanded={open}>
      <div className="photo" aria-hidden="true"><span>{listing.suburb}</span></div>
      <div className="cardBody">
        <h3>{listing.title}</h3>
        <p className="price">${trueCost}/week <span>{listing.billsIncluded ? "incl. bills" : "incl. est. bills"}</span></p>
        <div className="specs">
          <span>{listing.ptMinutes} min · {listing.mode}</span><span>{listing.distanceKm} km</span>
          <span>{listing.bedrooms} bed · {listing.bathrooms} bath</span><span>From {listing.available} · {listing.leaseWeeks} wks</span>
        </div>
        <p className="muted">{listing.type} · {listing.suburb} · Illustrative seed · value score {rankingScore(trueCost, listing.ptMinutes)}</p>
        {open && (
          <div className="expanded">
            <p>{listing.note}</p>
            {listing.householdCount !== undefined && (
              <div className="household" aria-label="Household">
                <span aria-label={`${listing.householdCount} people living there`}>👤 {listing.householdCount}</span>
                {listing.ageRange && <span>◷ {listing.ageRange}</span>}
                {listing.genderSplit && <span>{listing.genderSplit}</span>}
              </div>
            )}
            <button type="button" className="viewSource" onClick={(e) => e.stopPropagation()}>
              View source (illustrative seed — no original posting)
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
