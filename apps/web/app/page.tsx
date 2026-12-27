import Link from "next/link";
import SearchBar from "./SearchBar";
export default function Home() {
  return (<>
    <section className="hero">
      <div className="heroInner">
        <h1>Find student housing<span className="amber">.</span></h1>
        <p>Rooms, sublets and lease transfers near campus. Honest weekly prices, ranked by PT time.</p>
        <SearchBar />
        <p className="proof">True weekly cost incl. bills · Ranked by PT to campus · Stale and scam-risk flags</p>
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
