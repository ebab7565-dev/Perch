import ListingCard from "../ListingCard";
import SearchBar from "../SearchBar";
import { seedListings } from "../data";
export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string,string|undefined>> }) {
  const params = await searchParams;
  const q = (params.q ?? "").toLowerCase();
  const max = params.max && params.max !== "any" ? Number(params.max) : Infinity;
  const results = seedListings.filter(l =>
    (!q || l.suburb.toLowerCase().includes(q) || l.title.toLowerCase().includes(q)) &&
    l.rent + (l.billsIncluded ? 0 : l.estimatedBills) <= max);
  return (
    <section className="results">
      <h1>{results.length} illustrative places near Monash Clayton</h1>
      <p className="muted">Seed data for Phase 0 layout and ranking tests. Not live inventory.</p>
      <SearchBar />
      <div className="grid">{results.map(l => <ListingCard key={l.id} listing={l} />)}</div>
      {results.length === 0 && <p>No seed places match. Try clearing the suburb or budget.</p>}
    </section>
  );
}
