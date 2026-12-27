import Link from "next/link";
import SearchBar from "./SearchBar";
import TerraceArt from "./TerraceArt";
export default function Home() {
  return (<>
    <section className="hero">
      <TerraceArt className="heroArt" />
      <div className="heroInner">
        <h1>Find student housing<span className="amber">.</span></h1>
        <p>Every listing type near your campus, priced honestly.</p>
        <SearchBar />
        <div className="proofFacts">
          <p><strong>True weekly cost</strong><span>Rent plus estimated bills.</span></p>
          <p><strong>Ranked by PT time</strong><span>The trip to campus, not distance.</span></p>
          <p><strong>Scam &amp; stale flagged</strong><span>Never pay before inspecting.</span></p>
        </div>
      </div>
      <a className="scrollLink" href="#post">Have a room to fill? Post a listing ↓</a>
    </section>
    <section id="post" className="postSection">
      <h2>Post a listing</h2>
      <p>Free direct posting with moderation, relay-only contact and honest expiry. <Link href="/post"><strong>Post a room, sublet or lease transfer →</strong></Link></p>
      <p>Looking instead? <Link href="/wanted"><strong>Add a room-wanted post →</strong></Link></p>
    </section>
  </>);
}
