/** One word on the left, and a line to each thing it could mean. */
export default function Fan({ word, readings }: { word: string; readings: string[] }) {
  const n = readings.length;
  return (<div className="fan" key={word}>
    <b>“{word}”</b>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{readings.map((r, i) => { const y = ((i + 0.5) / n) * 100; return <path key={r} vectorEffect="non-scaling-stroke" style={{ stroke: `var(--h${i})` }} d={`M0 50C55 50 45 ${y} 100 ${y}`} />; })}</svg>
    <ul aria-live="polite">{readings.map((r, i) => <li key={r} style={{ ["--h" as string]: `var(--h${i})` }}>{r}</li>)}</ul>
  </div>);
}
