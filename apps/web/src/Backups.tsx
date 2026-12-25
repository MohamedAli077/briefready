import { useEffect, useState } from "react";
import { cloudCopies, type Copy } from "./cloud";

const when = (s: number) => new Date(s * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Older versions and deleted projects that the account keeps by itself. */
export default function Backups({ restore }: { restore: (id: string, day: string) => Promise<boolean> }) {
  const [list, setList] = useState<Copy[] | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState("");
  const load = async () => { setErr(""); const r = await cloudCopies(); if (r.ok) setList(r.data); else setErr(r.error); };
  useEffect(() => { void load(); }, []);
  const back = async (c: Copy) => { setBusy(c.id); if (await restore(c.id, when(c.at))) setList(l => l && l.filter(x => (c.deleted ? x.project !== c.project : x.id !== c.id))); setBusy(""); };
  if (err) return <p className="err" role="alert">{err} <button className="link" onClick={() => void load()}>Try again</button></p>;
  if (!list) return <p className="muted" role="status">Loading…</p>;
  // Of a deleted project only the last version is shown.
  const gone = list.filter((c, i) => c.deleted && list.findIndex(x => x.project === c.project) === i), old = list.filter(c => !c.deleted);
  if (!gone.length && !old.length) return <p className="muted">Nothing here yet. The first copy is made when you change a project that is already saved.</p>;
  const rows = (cs: Copy[], word: string) => <ul className="dlist">{cs.map(c => <li key={c.id}><span className="bkn"><b>{c.name}</b><small>{word} {when(c.at)}</small></span><button className="link" disabled={!!busy} aria-label={`Restore ${c.name}, ${when(c.at)}`} onClick={() => void back(c)}>{busy === c.id ? "Restoring…" : "Restore"}</button></li>)}</ul>;
  return <div className="bks">{gone.length > 0 && <><h3>Deleted projects</h3>{rows(gone, "Deleted")}</>}{old.length > 0 && <><h3>Older versions</h3><p className="hint">Restoring one adds it next to the project you have now. Nothing is replaced.</p>{rows(old, "Version until")}</>}</div>;
}
