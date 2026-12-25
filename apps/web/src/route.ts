import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

/** Every screen has an address, so the browser's Back, Forward and Refresh work: "" (home), "#about", "#clients", "#money", "#demo", "#demo-money", "#p/<project>/<step>". */
export interface Route { id: string; step: string }
export const projectHash = (id: string, step: string) => `#p/${id}/${step}`;
export function parseRoute(hash: string): Route | null {
  const m = hash.match(/^#p\/([\w-]+)\/([1-4]|score)$/);
  return m && { id: m[1], step: m[2] };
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
