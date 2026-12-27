import { useEffect, useState } from "react";
import { translated } from "../asks/links";
import { known, LANGS, say, type Lang } from "./index";

/** Three buttons, each in its own script, so nobody has to read English to find their language. */
export default function LangPick({ lang, pick }: { lang: Lang; pick: (l: Lang) => void }) {
  return (<div className="lpick" role="group" aria-label={say(lang, "Language")}>{LANGS.map(l => <button key={l.id} lang={l.id} aria-pressed={lang === l.id} onClick={() => pick(l.id)}>{l.own}</button>)}</div>);
}

const cache = new Map<string, Record<string, string>>();
/**
 * Turns any line on a client page into the chosen language. Fixed lines come from our own list. The rest is asked
 * from the server once, and a line that cannot be translated safely stays as it was written.
 */
export function useLines(kind: "asks" | "approvals", token: string, lang: Lang, lines: string[]) {
  const [state, setState] = useState<"ready" | "loading" | "failed">("ready");
  const [, redraw] = useState(0);
  const id = `${kind}/${token}/${lang}`, need = lang !== "en" && lines.some(l => l.trim() && known(l, lang) === undefined);
  useEffect(() => {
    if (!need || cache.has(id)) { setState("ready"); return; }
    let gone = false; setState("loading");
    void translated(kind, token, lang).then(t => { if (t) cache.set(id, t); if (!gone) { setState(t ? "ready" : "failed"); redraw(n => n + 1); } });
    return () => { gone = true; };
  }, [id, need]); // eslint-disable-line react-hooks/exhaustive-deps
  const got = cache.get(id);
  /** "Definition of done: when all pages open": the first half is the app's own word, so it is always in the client's language. */
  const half = (t: string) => { const m = lang === "en" ? null : t.trim().match(/^([A-Z][^:“]{3,40}):\s*([^]+)$/), l = m && known(m[1], lang); return l ? `${l}: ${m![2]}` : t; };
  const line = (t: string) => known(t, lang) ?? got?.[t.trim()] ?? half(t);
  const byAi = (t: string) => lang !== "en" && known(t, lang) === undefined && !!got?.[t.trim()];
  const left = need && state !== "loading" && lines.some(l => l.trim() && known(l, lang) === undefined && !got?.[l.trim()]);
  return { line, byAi, loading: state === "loading", left, some: lines.some(byAi) };
}
