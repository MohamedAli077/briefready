import { useState, useEffect } from "react";
import Composer from "./Composer";
import Reader from "./landing/Reader";
import { useSeen } from "./landing/useSeen";
import Fan from "./landing/Fan";
import { toMessageBox } from "./nav";
import { Moon, Sun, User } from "./icons";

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
const NUMS: [number, string, string][] = [[43, "", "test requests, all passing"], [0, "", "points without a real quote in those tests"], [3, "", "languages: English, Hindi, and Telugu, typed or spoken"], [9, "", "project types with their own checklist"]];

interface Props { tour: () => void; draft: string; setDraft: (s: string) => void; start: () => void; demo: () => void; whole: () => void; /** Nine made-up clients to look around in. */ demoSpace: () => void; me: string; setMe: (s: string) => void; exclude: string[]; setExclude: (s: string[]) => void; from: string; setFrom: (s: string) => void; note: (s: string) => void; account: React.ReactNode; onSignIn: () => void; /** Your projects, or those of this browser without an account. */ onClients?: () => void; theme: "light" | "dark"; toggleTheme: () => void }
export default function Landing({ tour, draft, setDraft, start, demo, whole, demoSpace, me, setMe, exclude, setExclude, from, setFrom, note, account, onSignIn, onClients, theme, toggleTheme }: Props) {
  const [word, setWord] = useState("modern");
  const steps = useSeen<HTMLOListElement>(), versus = useSeen<HTMLDivElement>();
  useEffect(() => {
    const nav = document.querySelector(".lnav");
    const onScroll = () => nav?.classList.toggle("stuck", window.scrollY > 12);
    onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  return (
    <div className="land">
      <nav className="lnav">
        <span className="brand"><span className="mark">B</span>BriefReady</span>
        <div className="links"><button onClick={toMessageBox}>Try it</button><button onClick={() => go("how")}>How it works</button><button onClick={() => go("why")}>Why it’s different</button>{onClients && <button onClick={onClients}>My clients</button>}</div>
        <div className="navact"><button className="ibtn" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"}>{theme === "dark" ? <Sun /> : <Moon />}</button>
          <button className="btn primary" onClick={toMessageBox}>Review a request</button>
          {account ?? <button className="btn ghost withi" onClick={onSignIn}><User />Sign in</button>}</div>
      </nav>

      <header className="hero2">
        <div className="wrap">
          <h1>Messy messages in.<br />A clear agreement out.</h1>
          <p className="hsay">Turn a client’s messages into a clear project brief, get their yes, and stop doing extra work for free. In English, Hindi and Telugu.</p>
          <div className="hcta">
            <button className="btn primary big" onClick={toMessageBox}>Review a request</button>
            <button className="tourbtn" onClick={tour}><span className="disc"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3l12 7-12 7z" /></svg></span><span>Take the tour<small>About 90 seconds, with a demo project</small></span></button>
            <button className="dcard" onClick={demoSpace}><b>Judges: open the demo</b><span>9 made-up clients, no account, every screen filled in. It runs only in this browser. To try the AI, use Review a request</span></button>
          </div>
          <Reader />
        </div>
        <p className="wrap fine">No account needed. Emails, phone numbers and many addresses are hidden before text reaches the AI, but not every address is recognised. Take out private details before you paste.</p>
      </header>

      <section id="try" className="try">
        <div className="wrap">
          <h2>Try it with a real message</h2>
          <p className="lede2">Paste a WhatsApp message or email, import a whole chat, or just speak it.</p>
          <Composer demo={demo} whole={whole} draft={draft} setDraft={setDraft} start={start} me={me} setMe={setMe} exclude={exclude} setExclude={setExclude} from={from} setFrom={setFrom} note={note} />
        </div>
      </section>

      <div className="marquee" aria-hidden="true"><div className="mtrack">{[0, 1].map(k => <span key={k}>{VAGUE.map(w => <em key={w}>“{w}”</em>)}</span>)}</div></div>

      <section id="how" className="wrap flows">
        <h2>From message to clear brief in four steps</h2>
        <ol className="line4" ref={steps}>{STEPS.map(([t, d], i) => <li key={t} style={{ ["--h" as string]: `var(--h${i})`, ["--i" as string]: i }}><h3>{t}</h3><p>{d}</p></li>)}</ol>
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
        <div className="versus" ref={versus}>
          <div><h3>A generic AI prompt adds</h3>
            <ul className="made">{["Razorpay integration", "Google login", "30-day deadline", "Admin dashboard"].map((t, i) => <li key={t} style={{ ["--i" as string]: i }}><s>{t}</s></li>)}</ul>
            <p>Four requirements the client never mentioned, presented as facts.</p></div>
          <div><h3>BriefReady keeps</h3>
            <ul>{["Clothing store website", "Online payments", "₹20,000 budget", "Which payment gateway?", "By what date?"].map((t, i) => <li key={t} className={i > 2 ? "open" : undefined} style={{ ["--i" as string]: i + 1 }}>{t}</li>)}</ul>
            <p>What the client said, with their words. Open points become questions.</p></div>
        </div>
        <div className="trio">
          <article><h3>EvidenceGuard</h3><p>A point the AI finds counts as clear only with an exact quote from the message. When the meaning looks uncertain, it is marked so you can ask the client.</p></article>
          <article><h3>ContextIQ</h3><p>A shop, a logo and an app need different decisions. Questions change with the kind of project.</p></article>
          <article><h3>ReadyLoop</h3><p>Paste the client’s reply and watch decisions settle, with the earlier evidence kept and a readiness score that shows what still blocks a quote.</p></article>
        </div>
        <div className="nums">{NUMS.map(([n, suf, l]) => <div key={l} className="num"><b>{n}{suf}</b><span>{l}</span></div>)}</div>
        <p className="fine">Built-in rules work even without the AI service, and every AI result is checked against the client’s own words.</p>
      </section>

      <footer className="lfoot wrap"><b>BriefReady</b><span>From a client’s message to a scope they said yes to.</span><span>© {new Date().getFullYear()} BriefReady</span></footer>
    </div>
  );
}
