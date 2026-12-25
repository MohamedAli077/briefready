/** The sign-in picture: the path from a client's message up to a clear yes. */
const PATH = "M90 720C260 740 330 660 250 590S330 470 450 480S600 380 500 320S560 200 660 190";
const STOPS: { x: number; y: number; at: number; t: string; d: string; tx: number; ty: number; a: "start" | "middle" | "end"; icon: string; yes?: boolean }[] = [
  { x: 100, y: 722, at: 0, t: "Message", d: "Paste the chat", tx: 150, ty: 790, a: "start", icon: "M-9 -7h18v12h-10l-5 5v-5h-3z" },
  { x: 262, y: 560, at: 0.33, t: "Read", d: "See what is clear", tx: 192, ty: 560, a: "end", icon: "M-11 0C-6 -8 6 -8 11 0C6 8 -6 8 -11 0ZM3.5 0a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0" },
  { x: 540, y: 440, at: 0.66, t: "Ask", d: "Send questions", tx: 588, ty: 470, a: "start", icon: "M-4.500 -4a4.500 4.500 0 1 1 6.500 4c-1.500 .9-2 1.700-2 3.200M0 8.500v.2" },
  { x: 660, y: 190, at: 1, t: "Agree", d: "Get a clear yes", tx: 660, ty: 112, a: "middle", icon: "M-8 0l5.500 6L8 -6", yes: true },
];
export default function Climb() {
  return (<svg className="climb" viewBox="30 70 720 760" aria-hidden="true">
    <path className="hill" d="M-900 1500V980L-160 700L48 780L300 520L420 610L660 236L1500 900V1500Z" />
    <path className="road" d={PATH} /><path className="way" d={PATH} pathLength={1} /><path className="spark" d={PATH} pathLength={100} />
    {STOPS.map(s => <g key={s.t} className={s.yes ? "stop yes" : "stop"} style={{ ["--at" as string]: s.at }}>
      <g transform={`translate(${s.x} ${s.y})`}><g className="pin"><circle className="gap" r={s.yes ? 42 : 34} /><circle className="dot" r={s.yes ? 34 : 26} /><path d={s.icon} transform={s.yes ? "scale(1.3)" : undefined} /></g></g>
      <text className="t" x={s.tx} y={s.ty} textAnchor={s.a}>{s.t}</text><text className="d" x={s.tx} y={s.ty + 27} textAnchor={s.a}>{s.d}</text></g>)}
  </svg>);
}
