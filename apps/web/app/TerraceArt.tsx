/**
 * Original SVG terrace streetscape in the Perch colour scheme.
 * Stands in for the POC hero/card photography until a licensed photo is
 * bought at commercial launch — never presented as a real listing photo.
 */
export default function TerraceArt({ seed = 0, className }: { seed?: number; className?: string }) {
  const roofs = ["#173f2c", "#2c5f47", "#8a5a2b", "#5b4a36", "#176b4a"];
  const walls = ["#f3e9d2", "#e9dcc0", "#f7f4ec", "#e4d3ae", "#efe3c8"];
  const houses = [0, 1, 2, 3, 4, 5, 6, 7].map(i => {
    const x = i * 102 + ((seed * 37) % 24) - 12;
    const h = 118 + ((seed + i * 3) % 4) * 16;
    return (
      <g key={i}>
        <rect x={x} y={300 - h} width="96" height={h} fill={walls[(seed + i) % walls.length]} />
        <path d={`M${x - 5} ${300 - h} L${x + 48} ${264 - h} L${x + 101} ${300 - h} Z`} fill={roofs[(seed + i) % roofs.length]} />
        <rect x={x + 12} y={300 - h + 22} width="18" height="34" fill="#fff" stroke="#b9a888" />
        <rect x={x + 66} y={300 - h + 22} width="18" height="34" fill="#fff" stroke="#b9a888" />
        <rect x={x + 38} y={300 - 52} width="24" height="52" fill="#176b4a" />
        <circle cx={x + 58} cy={300 - 26} r="2.5" fill="#e8a33d" />
        <rect x={x} y={300 - h + 68} width="96" height="5" fill="#d8c9a3" />
      </g>
    );
  });
  return (
    <svg className={className} viewBox="0 0 800 340" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="800" height="340" fill="#dcead9" />
      <circle cx="690" cy="58" r="30" fill="#e8a33d" />
      {houses}
      <rect y="300" width="800" height="40" fill="#2c5f47" />
      <rect y="296" width="800" height="5" fill="#e8a33d" />
      {[70, 300, 530, 720].map(x => (
        <g key={x}><rect x={x} y="252" width="5" height="48" fill="#4a3b28" />
          <circle cx={x + 2} cy="234" r="24" fill="#176b4a" /><circle cx={x - 15} cy="246" r="16" fill="#2c5f47" /></g>
      ))}
    </svg>
  );
}
