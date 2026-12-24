import { useState, useEffect, useRef } from "react";
import Composer from "./Composer";
import Tangle from "./landing/Tangle";
import Fan from "./landing/Fan";
import { Moon, Spark, Sun, User } from "./icons";

const WORDS: Record<string, string[]> = {
  modern: ["Minimal and clean", "Animated and bold", "Futuristic", "Whatever my competitor has"],
  affordable: ["₹5,000", "₹20,000", "₹50,000", "Cheaper than the last quote"],
  ASAP: ["Tomorrow", "This week", "Next month", "Before my launch event"],
  simple: ["Few features", "Easy to use", "Minimal design", "Quick to build"],
  secure: ["A login page", "Encryption", "Role-based access", "No hacking, ever"],
};

const STEPS = [
  ["Paste", "Drop in the client’s message."],
  ["Read", "See what is clear and what is missing."],
  ["Ask", "Send the questions that matter most."],
  ["Agree", "Get a clear yes before you start."],
];

const VAGUE = ["modern", "ASAP", "affordable", "jaldi chahiye", "simple", "premium", "user-friendly", "badhiya", "secure", "quickly", "like Amazon", "budget thoda kam"];
const NUMS: [number, string, string][] = [[43, "", "test requests, all passing"], [0, "", "invented facts in our tests: every point is quoted"], [3, "", "languages: English, Hindi, Telugu voice"], [9, "", "project types with their own checklist"]];

/** Counts up to a number when it scrolls into view. */
function CountUp({ to }: { to: number }) {
  const [v, setV] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      const t0 = performance.now(), d = 1100;
      const tick = (t: number) => { const k = Math.min(1, (t - t0) / d); setV(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el); return () => io.disconnect();
  }, [to]);
  return <span ref={ref}>{v}</span>;
}

interface Props { tour: () => void; resume?: React.ReactNode; draft: string; setDraft: (s: string) => void; start: () => void; demo: () => void; me: string; setMe: (s: string) => void; exclude: string[]; setExclude: (s: string[]) => void; from: string; setFrom: (s: string) => void; note: (s: string) => void; account: React.ReactNode; onSignIn: () => void; clients: number; onClients: () => void; theme: "light" | "dark"; toggleTheme: () => void }
export default function Landing({ tour, resume, draft, setDraft, start, demo, me, setMe, exclude, setExclude, from, setFrom, note, account, onSignIn, clients, onClients, theme, toggleTheme }: Props) {
  const [word, setWord] = useState("modern");
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>(".land section > *")];
    els.forEach((el, i) => { el.classList.add("rv"); el.style.setProperty("--d", (i % 4) * 90 + "ms"); });
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
    els.forEach(el => io.observe(el));
    const nav = document.querySelector(".lnav");
    const onScroll = () => nav?.classList.toggle("stuck", window.scrollY > 12);
    onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
    return () => { io.disconnect(); window.removeEventListener("scroll", onScroll); };
  }, []);
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  return (
    <div className="land">
      <nav className="lnav">
        <span className="brand"><span className="mark">B</span>BriefReady</span>
        <div className="links"><button onClick={() => go("try")}>Try it</button><button onClick={() => go("how")}>How it works</button><button onClick={() => go("why")}>Why it’s different</button>{clients > 0 && <button onClick={onClients}>My clients ({clients})</button>}</div>
        <div className="navact"><button className="ibtn" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"}>{theme === "dark" ? <Sun /> : <Moon />}</button>
          <button className="btn primary" onClick={() => go("try")}>Review a request</button>
          {account ?? <button className="btn ghost withi" onClick={onSignIn}><User />Sign in</button>}</div>
      </nav>
      {resume}

      <header className="hero2">
        <div className="wrap">
          <h1>Messy messages in.<br />A clear agreement out.</h1>
          <div className="hcta">
            <button className="btn primary big" onClick={() => go("try")}>Review a request</button>
            <button className="btn ghost big withi" onClick={tour}><Spark />Take the 60-second tour</button>
            <button className="link herolink" onClick={demo}>or try a live demo yourself</button>
          </div>
        </div>
        <Tangle />
        <p className="wrap fine">No account needed. Emails, phone numbers and addresses are hidden before any text reaches the AI.</p>
      </header>

      <section id="try" className="try">
        <div className="wrap">
          <h2>Try it with a real message</h2>
          <p className="lede2">Paste a WhatsApp message or email, import a whole chat, or just speak it.</p>
          <Composer demo={demo} draft={draft} setDraft={setDraft} start={start} me={me} setMe={setMe} exclude={exclude} setExclude={setExclude} from={from} setFrom={setFrom} note={note} />
        </div>
      </section>

      <div className="marquee" aria-hidden="true"><div className="mtrack">{[0, 1].map(k => <span key={k}>{VAGUE.map(w => <em key={w}>“{w}”</em>)}</span>)}</div></div>

      <section id="how" className="wrap flows">
        <h2>From message to clear brief in four steps</h2>
        <ol className="line4">{STEPS.map(([t, d], i) => <li key={t} style={{ ["--h" as string]: `var(--h${i})` }}><h3>{t}</h3><p>{d}</p></li>)}</ol>
      </section>

      <section id="words" className="wrap flows">
        <h2>One word, four different projects</h2>
        <p className="lede2">Pick a word to see how far apart the readings can be.</p>
        <div className="wpick" role="group" aria-label="Words clients use">{Object.keys(WORDS).map(w => <button key={w} aria-pressed={word === w} onClick={() => setWord(w)}>{w}</button>)}</div>
        <Fan word={word} readings={WORDS[word]} />
      </section>

      <section id="why" className="wrap flows">
        <h2>Why it’s not just another AI summary</h2>
        <p className="lede2">The client wrote: “Build a website for my clothing store with online payments. My budget is ₹20,000.”</p>
        <div className="versus">
          <div><h3>A generic AI prompt adds</h3>
            <ul className="made"><li><s>Razorpay integration</s></li><li><s>Google login</s></li><li><s>30-day deadline</s></li><li><s>Admin dashboard</s></li></ul>
            <p>Four requirements the client never mentioned, presented as facts.</p></div>
          <div><h3>BriefReady keeps</h3>
            <ul><li>Clothing store website</li><li>Online payments</li><li>₹20,000 budget</li><li className="open">Which payment gateway?</li><li className="open">By what date?</li></ul>
            <p>Only what was said. Everything else becomes a question.</p></div>
        </div>
        <div className="trio">
          <article><h3>EvidenceGuard</h3><p>Every point is tied to an exact quote from the message. Claims the quote doesn’t support are flagged, not accepted.</p></article>
          <article><h3>ContextIQ</h3><p>A shop, a logo and an app need different decisions. Questions change with the kind of project.</p></article>
          <article><h3>ReadyLoop</h3><p>Paste the client’s reply and watch decisions settle, with the earlier evidence kept and a readiness score that shows what still blocks a quote.</p></article>
        </div>
        <div className="nums">{NUMS.map(([n, suf, l]) => <div key={l} className="num"><b><CountUp to={n} />{suf}</b><span>{l}</span></div>)}</div>
        <p className="fine">Built-in rules work even without the AI service, and every AI result is checked against the client’s own words.</p>
      </section>

      <section id="limits" className="wrap flows">
        <h2>What it can’t do yet</h2>
        <ul className="lims">
          <li><b>Language.</b> The built-in rules read English and Roman Hindi. Devanagari, Telugu and heavy typos need the AI service.</li>
          <li><b>Meaning.</b> Quotes and numbers are verified. A deeper meaning check needs the AI layer we are building.</li>
          <li><b>Judgement.</b> The readiness score is a guide, and projects outside websites, shops, restaurants, logos, apps and ML use a general checklist.</li>
          <li><b>Decisions.</b> It drafts and flags. You and the client still decide.</li>
        </ul>
      </section>
      <footer className="lfoot wrap"><b>BriefReady</b><span>From a client’s message to a scope they said yes to.</span><span>© {new Date().getFullYear()} BriefReady</span></footer>
    </div>
  );
}
