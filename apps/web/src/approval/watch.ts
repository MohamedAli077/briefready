import { useEffect, useRef } from "react";
import { failed, readLink, type Answer } from "./links";

/** Looks for the client's answer to every open link while the project is on screen. Each answer is handed over once. Null means the server does not know the link. */
export function useAnswers(tokens: string[], onAnswer: (token: string, a: Answer | null) => void) {
  const latest = useRef(onAnswer); latest.current = onAnswer;
  const key = tokens.join(" ");
  useEffect(() => {
    if (!key) return;
    let gone = false; const done = new Set<string>();
    const look = async () => {
      if (document.hidden) return;
      for (const t of key.split(" ")) {
        if (gone || done.has(t)) continue;
        const r = await readLink(t);
        if (gone || failed(r) || r?.status === "pending") continue;
        done.add(t); latest.current(t, r);
        return; // the next one is read after this answer is in place
      }
    };
    void look(); const id = setInterval(look, 4000); document.addEventListener("visibilitychange", look); // back from the other tab: look at once
    return () => { gone = true; clearInterval(id); document.removeEventListener("visibilitychange", look); };
  }, [key]);
}
