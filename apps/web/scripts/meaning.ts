import { forMeaning, together } from "./score2";
/** Every point the app would send to the meaning check, with the decision each one settles. */
export const pointsOf = (c: any, ai: any) => { const all = together(c, ai); return (forMeaning(c, ai) as any[]).map(p => { const r = all.find(x => x.id === p.id)!; return { ...p, key: r.weightKey ?? null, category: r.category, ai: r.ai }; }); };
export { read } from "./score2";
export { afterCheck, claimKey } from "../src/meaning";
