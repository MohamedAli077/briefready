import { useCallback, useEffect, useRef, useState } from "react";

/** Made-up client messages. A part with a number is the client's own words for that answer. */
interface Sample { name: string; parts: (string | [string, number])[]; out: [label: string, value: string, ask?: boolean][] }
const SAMPLES: Sample[] = [
  { name: "Online store", parts: ["Hi, need a ", ["website for my store", 0], ". Budget is ", ["around ₹40,000", 1], ". ", ["Razorpay", 2], " is fine. Make it ", ["modern", 4], ", jaldi chahiye, ", ["by 20 January", 3], "."],
    out: [["What to build", "Store website"], ["Budget", "Around ₹40,000"], ["Payment", "Razorpay"], ["Ready by", "20 January"], ["Not clear, so ask", "Modern how?", true]] },
  { name: "Logo", parts: ["I want a ", ["logo for my bakery", 0], ". The name is ", ["Sweet Crumb", 2], ". I can spend ", ["₹5,000", 1], ". Something ", ["simple", 4], ", and send it ", ["by Friday", 3], " please."],
    out: [["What to build", "Bakery logo"], ["Budget", "₹5,000"], ["Name", "Sweet Crumb"], ["Ready by", "Friday"], ["Not clear, so ask", "Simple how?", true]] },
  { name: "Gym app", parts: ["Bhai, ", ["gym ke liye app", 0], " chahiye. ", ["Members fees pay", 2], " kar sake. Budget ", ["₹80,000", 1], " hai. ", ["March tak", 3], ", aur ", ["premium", 4], " dikhna chahiye."],
    out: [["What to build", "Gym app"], ["Budget", "₹80,000"], ["Must do", "Members pay fees"], ["Ready by", "March"], ["Not clear, so ask", "Premium how?", true]] },
];
const calm = () => window.matchMedia("(prefers-reduced-motion:reduce)").matches;
const HOLD = 4200;

/** The opening of the home page: a message is written, read, and its words fly down to become answers. */
export default function Reader() {
  const [n, setN] = useState(0), [run, setRun] = useState(0), [found, setFound] = useState<number[]>([]), [landed, setLanded] = useState<number[]>([]);
  const [still, setStill] = useState(calm), [seen, setSeen] = useState(true), [over, setOver] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null), held = useRef(false);
  const s = SAMPLES[n], all = landed.length === s.out.length;
  held.current = still || !seen;

  const show = useCallback((i: number) => { setFound([]); setLanded([]); setOver(null); setN(i); setRun(r => r + 1); }, []);

  useEffect(() => { const io = new IntersectionObserver(e => setSeen(e[0].isIntersecting), { threshold: 0.15 }); if (box.current) io.observe(box.current); return () => io.disconnect(); }, []);

  // One run: the words appear, then each phrase lights up in reading order and flies to its answer.
  useEffect(() => {
    const order = s.parts.flatMap(p => typeof p === "string" ? [] : [p[1]]);
    if (calm()) { setFound(order); setLanded(order); return; }
    const timers: number[] = [], flying: HTMLElement[] = [], at = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
    order.forEach((k, i) => at(1300 + i * 520, () => {
      setFound(f => [...f, k]);
      const root = box.current, a = root?.querySelector<HTMLElement>(`[data-said="${k}"]`), b = root?.querySelector<HTMLElement>(`[data-out="${k}"]`);
      if (!root || !a || !b) return setLanded(l => [...l, k]);
      // On a phone the words would fly across the message while it is being read. There the answer simply appears.
      if (window.innerWidth <= 640) return at(300, () => setLanded(l => l.includes(k) ? l : [...l, k]));
      const o = root.getBoundingClientRect(), from = a.getClientRects()[0], to = b.getBoundingClientRect(), fly = document.createElement("span");
      fly.className = "rfly"; fly.textContent = a.textContent; fly.style.setProperty("--h", `var(--h${k})`);
      const size = parseFloat(getComputedStyle(a).fontSize), end = parseFloat(getComputedStyle(b).fontSize);
      fly.style.fontSize = `${size}px`; root.append(fly); flying.push(fly);
      const x0 = from.left - o.left, y0 = from.top - o.top, x1 = to.left - o.left, y1 = to.top - o.top, z = end / size;
      fly.animate([
        { transform: `translate(${x0}px,${y0}px)`, opacity: 1 },
        { transform: `translate(${x0}px,${y0 - 14}px) scale(1.05)`, opacity: 1, offset: 0.22, easing: "cubic-bezier(.5,0,.2,1)" },
        { transform: `translate(${x1}px,${y1}px) scale(${z})`, opacity: 1, offset: 0.9 },
        { transform: `translate(${x1}px,${y1}px) scale(${z})`, opacity: 0 },
      ], { duration: 860, easing: "ease-out", fill: "both" });
      at(760, () => setLanded(l => l.includes(k) ? l : [...l, k])); at(880, () => fly.remove());
    }));
    return () => { timers.forEach(clearTimeout); flying.forEach(f => f.remove()); };
  }, [n, run, s]);

  // Rest on the answer, then go on to the next message.
  useEffect(() => { if (!all || still || !seen || over !== null) return; const t = window.setTimeout(() => { if (!held.current) show((n + 1) % SAMPLES.length); }, HOLD); return () => clearTimeout(t); }, [all, still, seen, over, n, show]);

  let word = 0;
  const words = (t: string) => t.split(/(\s+)/).map((w, i) => /^\s*$/.test(w) ? w : <span key={i} className="rw" style={{ ["--i" as string]: word++ }}>{w}</span>);
  return (<div className="reader" ref={box}>
    <div className="rmsgs">
      {SAMPLES.map((x, i) => i !== n && <p key={x.name} className="rmsg ghost" aria-hidden="true">{x.parts.map(p => typeof p === "string" ? p : p[0]).join("")}</p>)}
      <p key={run} className={"rmsg" + (found.length ? " rread" : "") + (over !== null ? " has" : "")}>{s.parts.map((p, i) => typeof p === "string" ? <span key={i}>{words(p)}</span>
        : <span key={i} data-said={p[1]} className={"rsaid" + (found.includes(p[1]) ? " on" : "") + (over === p[1] ? " over" : "")} style={{ ["--h" as string]: `var(--h${p[1]})` }}>{words(p[0])}</span>)}</p>
    </div>
    <dl className={"rout" + (all ? " all" : "")} onPointerLeave={() => setOver(null)}>
      {s.out.map(([k, v, ask], i) => <div key={i} className={(landed.includes(i) ? "rin" : "") + (ask ? " rask" : "")} style={{ ["--h" as string]: `var(--h${i})` }} onPointerEnter={() => all && setOver(i)}>
        <dt>{k}</dt><dd data-out={i}><span key={run}>{v}</span></dd></div>)}
    </dl>
    <div className="rctl" role="group" aria-label="Example messages">
      {SAMPLES.map((x, i) => <button key={x.name} aria-pressed={i === n} onClick={() => show(i)}>{x.name}{i === n && all && !still && seen && over === null && <i key={run} style={{ animationDuration: `${HOLD}ms` }} />}</button>)}
      <button className="rpause" onClick={() => setStill(v => !v)} aria-label={still ? "Play the examples" : "Pause the examples"}><svg viewBox="0 0 20 20" aria-hidden="true">{still ? <path d="M6 4l10 6-10 6z" /> : <path d="M5 4h3.500v12H5zM11.500 4H15v12h-3.500z" />}</svg></button>
    </div>
  </div>);
}
