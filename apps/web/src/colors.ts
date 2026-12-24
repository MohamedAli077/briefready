import type { Requirement } from "./types";

const hue = (i: number) => `var(--h${i % 6})`;
/** One colour per client, always the same for the same name. */
export const clientColor = (name: string) => hue([...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7));
/** One colour per phrase the client wrote, in reading order. The chat and the word map share it. */
export const phraseColors = (reqs: Requirement[]) =>
  new Map(reqs.filter(r => r.start !== undefined && r.status !== "Missing").sort((a, b) => a.start! - b.start!).map((r, i) => [r.id, hue(i)]));
