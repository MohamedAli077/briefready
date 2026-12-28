import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

/** Every screen has an address, so the browser's Back, Forward and Refresh work: "" (home), "#about", "#clients", "#money", "#demo", "#demo-money", "#p/<project>/<step>", and "#p/<project>/<step>/<tab>" for the small tabs inside a step. */
export interface Route { id: string; step: string; part?: string }
/** The small tabs of each step. The first one has no name in the address. */
export const TABS: Record<string, readonly string[]> = { 1: ["open", "agreed", "message", "map"], 2: ["pick", "own", "send", "reply"], 3: ["card", "send", "brief", "list"], 4: ["new", "story", "history"] };
export const projectHash = (id: string, step: string, part?: string) => `#p/${id}/${step}${part && (TABS[step]?.indexOf(part) ?? 0) > 0 ? "/" + part : ""}`;
export function parseRoute(hash: string): Route | null {
  const m = hash.match(/^#p\/([\w-]+)\/([1-4]|score)(?:\/([a-z]+))?$/);
  if (!m || (m[3] && !((TABS[m[2]]?.indexOf(m[3]) ?? 0) > 0))) return null;
  return m[3] ? { id: m[1], step: m[2], part: m[3] } : { id: m[1], step: m[2] };
}
/** The part of the address this app controls. In-page links such as #how count as home. */
export const appHash = (hash: string) => (parseRoute(hash) || /^#(?:about|clients|money|demo|demo-money)$/.test(hash) ? hash : "");

const KEY = "briefready.typing.";
/** Text the user is still typing. It survives leaving the screen and refreshing, until it is used or the tab closes. */
export function useTyping(key: string): [string, Dispatch<SetStateAction<string>>] {
  const [v, setV] = useState(() => { try { return sessionStorage.getItem(KEY + key) ?? ""; } catch { return ""; } });
  useEffect(() => { try { if (v) sessionStorage.setItem(KEY + key, v); else sessionStorage.removeItem(KEY + key); } catch { /* storage blocked: typing still works */ } }, [key, v]);
  return [v, setV];
}
