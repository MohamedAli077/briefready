import { useEffect, useState } from "react";
import { cloudCopies, cloudCopy, dropCopy, type Copy } from "./cloud";
import { bookOf, moneyOf, totalOf } from "./deal/book";
import { show } from "./deal/money";
import type { Project } from "./store";

const when = (s: number) => new Date(s * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** What is in a backup, to read only. Nothing is restored by looking. */
function Look({ p }: { p: Project }) {
  const deal = bookOf(p.book).deal, total = totalOf(deal).minor, cur = moneyOf(deal), ok = (p.reqs ?? []).filter(r => r.status === "Confirmed"), open = (p.reqs ?? []).filter(r => r.status !== "Confirmed");
  return <div className="bkl">
    <p>{p.signed ? `Approved ${p.signed.at}` : "Not approved"}{total !== undefined && cur ? `, ${show(total, cur)}` : ""}</p>
    {ok.length > 0 && <><h3>Agreed points</h3><ul>{ok.map((r, i) => <li key={i}>{r.text}</li>)}</ul></>}
    {open.length > 0 && <><h3>Still open</h3><ul>{open.map((r, i) => <li key={i}>{r.text}</li>)}</ul></>}
    <h3>Message</h3><pre tabIndex={0}>{[p.raw, ...(p.replies ?? [])].join("\n\n")}</pre></div>;
}

/** Older versions and deleted projects that the account keeps by itself. */
export default function Backups({ restore }: { restore: (id: string, day: string) => Promise<boolean> }) {
  const [list, setList] = useState<Copy[] | null>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(""), [bad, setBad] = useState("");
  const load = async () => { setErr(""); const r = await cloudCopies(); if (r.ok) setList(r.data); else setErr(r.error); };
  useEffect(() => { void load(); }, []);
  const [look, setLook] = useState<{ c: Copy; p: Project } | null>(null);
  const peek = async (c: Copy) => { setBusy(c.id); setBad(""); const r = await cloudCopy(c.id); setBusy(""); if (r.ok) setLook({ c, p: r.data }); else setBad(r.error); };
  const drop = async (c: Copy) => {
    if (!confirm(c.deleted ? `Delete “${c.name}” and all its older versions for ever? Nobody can bring it back.` : `Delete this version of “${c.name}” for ever? The project you have now stays.`)) return;
    setBusy(c.id); setBad(""); const r = await dropCopy(c.id); setBusy(""); if (!r.ok && r.status !== 404) return setBad(r.error);
    setLook(null); setList(l => l && l.filter(x => (c.deleted ? x.project !== c.project : x.id !== c.id)));
  };
  const back = async (c: Copy) => { setBusy(c.id); if (await restore(c.id, when(c.at))) { setLook(null); setList(l => l && l.filter(x => (c.deleted ? x.project !== c.project : x.id !== c.id))); } setBusy(""); };
  if (err) return <p className="err" role="alert">{err} <button className="link" onClick={() => void load()}>Try again</button></p>;
  if (!list) return <p className="muted" role="status">Loading…</p>;
  const acts = (c: Copy) => <><button className="link" disabled={!!busy} aria-label={`Restore ${c.name}, ${when(c.at)}`} onClick={() => void back(c)}>{busy === c.id ? "Please wait…" : "Restore"}</button><button className="link bad" disabled={!!busy} aria-label={`Delete for ever: ${c.name}, ${when(c.at)}`} onClick={() => void drop(c)}>Delete</button></>;
  const oops = bad && <p className="err" role="alert">{bad}</p>;
  if (look) return <div className="bks"><button className="link" autoFocus onClick={() => setLook(null)}>Back to all backups</button><h3>{look.c.name}, {when(look.c.at)}</h3>{oops}<Look p={look.p} /><div className="bka">{acts(look.c)}</div></div>;
  // Of a deleted project only the last version is shown.
  const gone = list.filter((c, i) => c.deleted && list.findIndex(x => x.project === c.project) === i), old = list.filter(c => !c.deleted);
  if (!gone.length && !old.length) return <p className="muted">Nothing here yet. The first copy is made when you change a project that is already saved.</p>;
  const left = (c: Copy) => Math.max(0, Math.ceil(30 - (Date.now() / 1000 - c.at) / 86400));
  const rows = (cs: Copy[], word: string) => <ul className="dlist">{cs.map(c => <li key={c.id}><span className="bkn"><b>{c.name}</b><small>{word} {when(c.at)}{c.deleted ? `, kept ${left(c)} more day${left(c) === 1 ? "" : "s"}` : ""}</small></span><span className="bka"><button className="link" disabled={!!busy} aria-label={`Preview ${c.name}, ${when(c.at)}`} onClick={() => void peek(c)}>Preview</button>{acts(c)}</span></li>)}</ul>;
  return <div className="bks">{oops}{gone.length > 0 && <><h3>Deleted projects</h3>{rows(gone, "Deleted")}</>}{old.length > 0 && <><h3>Older versions</h3><p className="hint">Restoring one adds it next to the project you have now. Nothing is replaced.</p>{rows(old, "Version until")}</>}</div>;
}
