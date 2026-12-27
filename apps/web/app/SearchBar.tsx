export default function SearchBar() {
  return (
    <form className="searchBar" action="/search" method="get">
      <label>Campus<select name="campus" defaultValue="monash-clayton">
        <option value="monash-clayton">Monash Clayton</option><option value="monash-caulfield">Monash Caulfield</option>
        <option value="unimelb-parkville">UniMelb Parkville</option><option value="rmit-city">RMIT City</option>
        <option value="deakin-burwood">Deakin Burwood</option><option value="latrobe-bundoora">La Trobe Bundoora</option>
        <option value="swinburne-hawthorn">Swinburne Hawthorn</option></select></label>
      <label>Suburb or stop<input name="q" placeholder="Clayton, Huntingdale…" /></label>
      <label>Listing type<select name="type" defaultValue="any">
        <option value="any">Any type</option><option value="room">Room</option><option value="sublet">Sublet</option>
        <option value="lease_transfer">Lease transfer</option><option value="studio">Studio</option><option value="whole_property">Whole property</option><option value="homestay">Homestay</option></select></label>
      <label>Max per week<select name="max" defaultValue="">
        <option value="">Any budget</option><option value="250">Up to $250</option>
        <option value="300">Up to $300</option><option value="400">Up to $400</option><option value="500">Up to $500</option></select></label>
      <button type="submit">Search</button>
      <details className="refine"><summary>Refine</summary>
        <label>Move in by<input type="date" name="availableBy" /></label>
      </details>
    </form>
  );
}
