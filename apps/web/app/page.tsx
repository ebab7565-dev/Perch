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
      <p>Phase 0 shell only. Direct posting, verification and moderation arrive in Phase 1. No live listings are accepted here yet.</p>
    </section>
  </>);
}
