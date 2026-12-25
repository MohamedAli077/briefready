import { useState } from "react";
import { LEVEL, type Risk } from "./risk";
import "./checks.css";

/** "Check before you send": the few things that could cause trouble later, each with one button that deals with it. */
export default function Checks({ risks, onAct, onSkip, skipped, onUnskip, people, boss, setBoss }: { risks: Risk[]; onAct: (r: Risk) => void; onSkip: (r: Risk) => void; skipped: number; onUnskip: () => void; people: string[]; boss?: string; setBoss: (n: string) => void }) {
  const [all, setAll] = useState(false), high = risks.filter(r => r.level === "high").length, few = Math.max(high, 3), shown = all ? risks : risks.slice(0, few);
  if (!risks.length && !skipped) return null;
  return (<section className="checks" aria-label="Check before you send">
    <h2 className="rph">Check before you send</h2>
    {risks.length === 0 ? <p className="hint">Nothing left to check.</p> : <ul>{shown.map(r => <li key={r.id} data-level={r.level}>
      <div><span className="cklv">{LEVEL[r.level]}</span><b>{r.text}</b><p>{r.why}</p>
        {r.clash && people.length > 1 && <label className="ckboss">Who has the final word? <select value={boss ?? ""} onChange={e => setBoss(e.target.value)}><option value="">Not known</option>{people.map(p => <option key={p}>{p}</option>)}</select></label>}</div>
      <div className="ckact"><button className="rbtn" onClick={() => onAct(r)}>{r.act === "ask" ? "Ask the client" : "Fix it above"}</button>{!r.clash && <button className="link" onClick={() => onSkip(r)}>Does not matter here</button>}</div>
    </li>)}</ul>}
    {risks.length > few && <button className="link" onClick={() => setAll(v => !v)}>{all ? "Show fewer" : `Show ${risks.length - few} more`}</button>}
    {skipped > 0 && <button className="link" onClick={onUnskip}>Bring back {skipped} you hid</button>}
    <p className="hint">You can still send it. Anything open is listed as open, never as agreed.</p>
  </section>);
}
