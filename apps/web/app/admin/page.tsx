import observations from "../observations.json";
import refreshLog from "../refresh-log.json";
export const dynamic = "force-dynamic";
/** Staging catalogue admin: sources, checked dates, confidence, refresh log.
 *  Hidden in production mode; staging itself is SSO-private/noindex. */
export default function AdminPage() {
  if (process.env.PERCH_PRODUCTION_MODE === "1" || process.env.PERCH_STAGING !== "1")
    return <section className="results"><h1>Not available</h1></section>;
  const obs = observations as { title: string; suburb: string; rentPerWeek: number;
    sourceName: string; sourceUrl: string; checkedAt: string; confidence: string }[];
  const log = refreshLog as { at: string; imported: number; catalogue: number;
    changes: { key: string; field: string; from: unknown; to: unknown }[] }[];
  return (
    <section className="results">
      <h1>Listings catalogue (staging)</h1>
      <p className="muted">{obs.length} real-source observations · refresh via
        <code> node scripts/refresh-listings.mjs &lt;file.json|csv&gt;</code> ·
        stale dropped after 21 days, demoted after 7 · see docs/listings-refresh.md</p>
      {obs.map((o, i) => (
        <article key={i} className="previewBox">
          <h3>{o.title}</h3>
          <p>{o.suburb} · ${o.rentPerWeek}/week · {o.sourceName} · checked {o.checkedAt.slice(0,10)} ·
            {" "}{o.confidence} confidence · <a href={o.sourceUrl} target="_blank" rel="noopener noreferrer">source</a></p>
        </article>
      ))}
      <h2>Refresh log</h2>
      {log.length === 0 && <p className="muted">No refreshes logged yet.</p>}
      {[...log].reverse().map((entry, i) => (
        <p key={i} className="muted">{entry.at} · imported {entry.imported} · catalogue {entry.catalogue} ·
          {" "}{entry.changes.length} changes{entry.changes.map(c =>
            ` · ${c.field} ${String(c.from)} → ${String(c.to)}`).join("")}</p>
      ))}
    </section>
  );
}
