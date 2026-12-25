import { useEffect, useRef, useState } from "react";

/** Copies text. Falls back to the older way where the browser has no clipboard access. True only when it worked. */
export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* try the older way */ }
  const back = document.activeElement as HTMLElement | null, t = document.createElement("textarea");
  t.value = text; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;top:0;left:-9999px";
  document.body.append(t); t.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch { /* blocked */ }
  t.remove(); back?.focus({ preventScroll: true });
  return ok;
}

/** For a copy button: "ok" is true for a moment after the text really was copied. */
export function useCopied(): [boolean, (text: string) => Promise<boolean>] {
  const [ok, setOk] = useState(false), t = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(t.current), []);
  return [ok, async text => { const done = await copyText(text); clearTimeout(t.current); setOk(done); if (done) t.current = setTimeout(() => setOk(false), 1800); return done; }];
}
