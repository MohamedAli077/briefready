import type { Project } from "./store";

/** Unfinished work on this device that is not in an account, newest first. */
export default function Resume({ items, open, hide }: { items: Project[]; open: (id: string) => void; hide: () => void }) {
  if (!items.length) return null;
  return (<div className="resume" role="region" aria-label="Unfinished work">
    <b>Continue where you left off</b>
    <div>{items.slice(0, 3).map(p => <button key={p.id} className="rbtn p" onClick={() => open(p.id)}>{p.name}</button>)}</div>
    <button className="close" aria-label="Hide" onClick={hide}>×</button>
  </div>);
}
