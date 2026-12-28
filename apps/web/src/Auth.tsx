import { useEffect, useRef, useState } from "react";
import Climb from "./visuals/Climb";
import { visit } from "./nav";
import { CodeField, useMail } from "./Account";
import { resetPassword, sendReset, serverUp, signIn, signUp } from "./cloud";

/** A demo account that is no account: these two open the demo workspace in this browser. The server never sees them. */
export const DEMO_LOGIN = { email: "judge@briefready.demo", password: "judge2026" };

/** Full-page sign-in / create-account screen. App closes it when a session starts. */
export default function Auth({ onClose, reason, demo }: { onClose: () => void; reason?: string; demo: () => void }) {
  const [mode, setMode] = useState<"in" | "up" | "forgot" | "code">("in"), mails = useMail(), code = useRef<HTMLInputElement>(null), [to, setTo] = useState("");
  // The browser owns these two values. Autofill can set them without telling React, so they are read on submit
  // instead of being mirrored in state, which could put the old empty value back.
  const email = useRef<HTMLInputElement>(null), pw = useRef<HTMLInputElement>(null);
  const [bad, setBad] = useState<{ email?: string; pw?: string }>({});
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  useEffect(() => { let on = true; void serverUp().then(up => { if (on) setOffline(!up); }); return () => { on = false; }; }, []);
  const pushed = useRef(false), modeNow = useRef(mode), turnTo = useRef<(m: typeof mode) => void>(() => undefined); modeNow.current = mode;
  useEffect(() => {
    // Own address (#signin) so the browser Back button returns to where the user was.
    pushed.current = location.hash !== "#signin";
    if (pushed.current) visit("#signin");
    // From "create an account" or "forgot password", Back goes to the sign-in form first.
    const back = () => { if (modeNow.current === "in") return onClose(); visit("#signin"); pushed.current = true; turnTo.current("in"); };
    window.addEventListener("popstate", back);
    const prev = document.title; document.title = "Sign in · BriefReady";
    return () => { window.removeEventListener("popstate", back); document.title = prev; if (location.hash === "#signin") history.replaceState(history.state, "", location.pathname + location.search); };
  }, [onClose]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); if (busy) return;
    if (mode === "code") {
      const c = code.current!.value.replace(/\s/g, ""), next = pw.current!.value;
      if (!/^\d{6}$/.test(c)) return setErr("The code has 6 digits.");
      if (next.length < 8) { setBad({ pw: "Use at least 8 characters." }); return pw.current!.focus(); }
      setBusy(true); const x = await resetPassword(to, c, next); setBusy(false); return setErr(x);
    }
    const mail = email.current!.value.trim(), pass = pw.current?.value ?? "";
    const b = { email: !mail ? "Enter your email." : !/^\S+@\S+\.\S+$/.test(mail) ? "That does not look like an email address." : undefined,
      pw: mode === "forgot" ? undefined : !pass ? "Enter your password." : mode === "up" && pass.length < 8 ? "Use at least 8 characters." : undefined };
    setBad(b);
    if (b.email) return email.current!.focus();
    if (b.pw) return pw.current!.focus();
    if (mode === "in" && mail.toLowerCase() === DEMO_LOGIN.email) { if (pass === DEMO_LOGIN.password) return demo(); setBad({ pw: `The demo password is ${DEMO_LOGIN.password}` }); return pw.current!.focus(); }
    if (mode === "forgot") { setBusy(true); const x = await sendReset(mail); setBusy(false); if (x) return setErr(x); setTo(mail); return setMode("code"); }
    setBusy(true);
    const r = mode === "in" ? await signIn(mail, pass) : await signUp(mail, pass);
    setBusy(false);
    if (r) setErr(r);
  };
  const turn = (m: typeof mode) => { setMode(m); setErr(""); setBad({}); }, swap = () => turn(mode === "in" ? "up" : "in"), fresh = mode === "up" || mode === "code"; turnTo.current = turn;
  return (<div className="authpage" role="main">
    <aside className="authart" aria-hidden="true">
      <span className="brand"><span className="mark">B</span>BriefReady</span>
      <Climb />
      <p className="authfoot">Your projects, approved scopes and client replies, in one place.</p>
    </aside>
    <section className="authside">
      <button type="button" className="authback" onClick={() => (mode !== "in" ? turn("in") : pushed.current ? history.back() : onClose())}>← Back</button>
      {offline ? <div className="authform">
        <h1>The server is not running</h1>
        <p className="muted">Accounts need the BriefReady server. On this computer, run start.bat and reload this page. You can still review a message without an account.</p>
        <button type="button" className="btn primary wide" onClick={() => { modeNow.current = "in"; if (pushed.current) history.back(); else onClose(); }}>Continue without an account</button>
      </div> : <form className="authform" onSubmit={submit} noValidate>
        <h1>{mode === "in" ? "Welcome back" : mode === "up" ? "Create your account" : mode === "forgot" ? "Forgot your password?" : "Choose a new password"}</h1>
        <p className="muted">{mode === "forgot" ? "We send a code to your email. With it you can choose a new password." : mode === "code" ? <>If <b>{to}</b> has an account, a code is on its way. It works for 15 minutes. Look in your spam folder too.</> : reason || (mode === "in" ? "Sign in to open your projects." : "Free. Your projects are private to you.")}</p>
        {mode !== "code" ? <label className="field">Email<input ref={email} id="email" name="email" type="email" inputMode="email" autoComplete="email" autoFocus defaultValue="" placeholder="you@example.com" aria-invalid={!!bad.email} aria-describedby={bad.email ? "e-email" : undefined} onInput={() => bad.email && setBad(b => ({ ...b, email: undefined }))} />{bad.email && <span className="ferr" id="e-email" role="alert">{bad.email}</span>}</label> : <CodeField field={code} />}
        {mode !== "forgot" && <label className="field">{mode === "code" ? "New password" : "Password"}
          <span className="pwrap"><input ref={pw} id="password" name="password" type={show ? "text" : "password"} autoComplete={fresh ? "new-password" : "current-password"} defaultValue="" aria-invalid={!!bad.pw} aria-describedby={bad.pw ? "e-pw" : undefined} onInput={() => bad.pw && setBad(b => ({ ...b, pw: undefined }))} placeholder={fresh ? "At least 8 characters" : ""} />
            <button type="button" className="pshow" onClick={() => setShow(v => !v)} aria-label={show ? "Hide password" : "Show password"}>{show ? "Hide" : "Show"}</button></span>{bad.pw && <span className="ferr" id="e-pw" role="alert">{bad.pw}</span>}</label>}
        {mode === "in" && mails && <p className="forgot"><button type="button" className="link" onClick={() => turn("forgot")}>Forgot password?</button></p>}
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary wide" disabled={busy}>{busy ? "Please wait…" : mode === "in" ? "Sign in" : mode === "up" ? "Create account" : mode === "forgot" ? "Send me a code" : "Save and sign in"}</button>
        {mode === "code" || mode === "forgot" ? <p className="swap">{mode === "code" && <><button type="button" className="link" onClick={() => turn("forgot")}>Send another code</button> · </>}<button type="button" className="link" onClick={() => turn("in")}>Back to sign in</button></p> : <p className="swap">{mode === "in" ? "New to BriefReady? " : "Already have an account? "}<button type="button" className="link" onClick={swap}>{mode === "in" ? "Create an account" : "Sign in"}</button></p>}
        {(mode === "in" || mode === "up") && <button type="button" className="dcard" onClick={demo}><b>Judges: open the demo account</b><span>Email: {DEMO_LOGIN.email}</span><span>Password: {DEMO_LOGIN.password}</span><span>One click opens it, no typing. 9 made-up clients. It runs only in this browser and starts again every day, so its links open only here.</span></button>}
        <p className="fine center">{mode === "up" ? (mails ? "We send you a code to confirm your email. You can start right away." : "Keep your password safe. It cannot be reset yet.") : "You do not need an account to use the app: go back and choose Review a request. An account adds a backup and your other devices."}</p>
      </form>}
    </section>
  </div>);
}
