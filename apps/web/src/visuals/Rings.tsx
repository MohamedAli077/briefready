/** The sign-in picture: one ring for each decision, a full three quarters when settled. Each fills as the client answers. */
const RINGS = ["Approval", "Payment", "Pages", "Date", "Budget"];
export default function Rings() {
  return (<svg className="rings" viewBox="0 0 440 440" aria-hidden="true">
    {RINGS.map((name, i) => { const r = 92 + i * 27; return <g key={name} style={{ ["--h" as string]: `var(--h${i})`, ["--i" as string]: i }}>
      <circle className="bg" cx="220" cy="220" r={r} pathLength={100} strokeDasharray="75 100" transform="rotate(-90 220 220)" />
      <circle className="fg" cx="220" cy="220" r={r} pathLength={100} strokeDasharray={`${[38, 75, 56, 75, 75][i]} 100`} transform="rotate(-90 220 220)" />
      <text x="204" y={220 - r + 5} textAnchor="end">{name}</text></g>; })}
    <text className="big" x="220" y="232" textAnchor="middle">88%</text><text className="sm" x="220" y="258" textAnchor="middle">ready to start</text>
  </svg>);
}
