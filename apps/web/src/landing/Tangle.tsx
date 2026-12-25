import { useEffect, useMemo, useState } from "react";

/** What the client wrote, and the line it settles. The last one was never said clearly, so it stays dashed. */
const STRANDS = [
  { k: "What to build", v: "Online store", words: ["Need a website for my store"] },
  { k: "Budget", v: "₹40,000", words: ["Budget is ₹30,000", "sorry, now ₹40,000"] },
  { k: "Payment", v: "Razorpay", words: ["Razorpay is fine"] },
  { k: "Ready by", v: "20 January", words: ["jaldi chahiye, by 20 Jan"] },
  { k: "Style", v: "Not clear, so ask", words: ["make it modern"], open: true },
];
const step = (a: number, b: number, t: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

interface Shape { w: number; h: number; cx: number; cy: number; rx: number; ry: number; from: [number, number][]; end: number; stop: number; down?: boolean; row: (i: number) => number; words: [number, number][][]; tk: number; tv: number }
const WIDE: Shape = { w: 1200, h: 430, cx: 400, cy: 215, rx: 205, ry: 150, from: [[-20, 70], [-20, 140], [-20, 215], [-20, 300], [-20, 370]], end: 800, stop: 930, row: i => 47 + i * 84,
  words: [[[70, 52]], [[24, 180], [430, 412]], [[622, 200]], [[60, 402]], [[640, 416]]], tk: 17, tv: 27 };
const TALL: Shape = { w: 380, h: 612, cx: 196, cy: 196, rx: 140, ry: 84, from: [[60, 82], [120, 82], [200, 82], [270, 82], [330, 82]], end: 40, stop: 120, down: true, row: i => 360 + i * 56,
  words: [[[4, 16]], [[4, 68], [238, 68]], [[262, 16]], [[4, 42]], [[266, 42]]], tk: 13, tv: 20 };

/** One smooth line: in from the edge, round and round the knot, then out to its own straight row. */
function path(s: Shape, i: number) {
  const [sx, sy] = s.from[i], ey = s.row(i), out: string[] = [];
  for (let n = 0; n <= 260; n++) {
    const t = n / 260, a = step(0, 0.2, t), b = step(0.72, 1, t), knot = a * (1 - step(0.66, 0.9, t)), w = t * Math.PI * 2;
    const x = sx + (s.cx - sx) * a + (s.end + (s.down ? i * -7 : 0) - s.cx) * (s.down ? step(0.74, 0.94, t) : b) + knot * s.rx * Math.sin(w * (2.1 + i * 0.23) + i * 1.3);
    const late = s.down ? step(0.82, 1, t) : step(0.68, 0.92, t);
    const y = sy + (s.cy - sy) * a + (ey - s.cy) * late + knot * s.ry * Math.cos(w * (1.7 + i * 0.31) + i * 2.1);
    out.push(`${n ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return out.join("") + `L${s.stop} ${ey}`;
}

/** The opening picture: a tangle of client messages that comes out as straight, separate decisions. */
export default function Tangle() {
  const [tall, setTall] = useState(() => window.matchMedia("(max-width:760px)").matches);
  const [on, setOn] = useState<number | null>(null), [again, setAgain] = useState(0);
  useEffect(() => { const m = window.matchMedia("(max-width:760px)"), f = () => setTall(m.matches); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, []);
  const s = tall ? TALL : WIDE;
  const paths = useMemo(() => STRANDS.map((_, i) => path(s, i)), [s]);
  return (<div className="tangled"><svg key={again} className={"tangle" + (on === null ? "" : " has")} viewBox={`0 0 ${s.w} ${s.h}`} role="img" onPointerLeave={() => setOn(null)}
    aria-label="A tangle of client messages comes out as clear lines: online store, 40,000 rupees, Razorpay, 20 January. The style was not clear, so it becomes a question.">
    {STRANDS.map((r, i) => <g key={r.k} className={"strand" + (r.open ? " open" : "") + (on === i ? " on" : "")} style={{ ["--h" as string]: `var(--h${i})`, ["--i" as string]: i }} onPointerEnter={() => setOn(i)}>
      <path className="hit" d={paths[i]} />
      <path className="str" pathLength={1} d={paths[i]} />
      <circle cx={s.stop} cy={s.row(i)} r={tall ? 5 : 7} />
      <text className="k" x={s.stop + (tall ? 16 : 24)} y={s.row(i) - (tall ? 8 : 10)} fontSize={s.tk}>{r.k}</text>
      <text className="v" x={s.stop + (tall ? 16 : 24)} y={s.row(i) + (tall ? 13 : 19)} fontSize={s.tv}>{r.v}</text>
    </g>)}
    {STRANDS.map((r, i) => r.words.map((w, j) => <text key={w} className={"said" + (on === i ? " on" : "")} style={{ ["--h" as string]: `var(--h${i})`, ["--i" as string]: i }} x={s.words[i][j][0]} y={s.words[i][j][1]} fontSize={tall ? 13 : 19}>{w}</text>))}
  </svg><button className="link replay" onClick={() => setAgain(n => n + 1)}>Play it again</button></div>);
}
