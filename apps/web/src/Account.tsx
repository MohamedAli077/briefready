import { useEffect, useRef, useState } from "react";
import { canMail, changePassword, confirmNewEmail, deleteAccount, sendNewEmail, sendVerify, verify } from "./cloud";
import { Folder, User } from "./icons";
import { askAgain, askedBefore } from "./voiceOk";

let known: Promise<boolean> | undefined;
/** True when the server can send emails. Asked once; a failed answer is asked again next time. */
export function useMail(): boolean {
  const [on, setOn] = useState(false);
  useEffect(() => { let here = true; known ??= canMail(); void known.then(x => { if (!x) known = undefined; if (here) setOn(x); }); return () => { here = false; }; }, []);
  return on;
}
export const CodeField = ({ field }: { field: React.RefObject<HTMLInputElement | null> }) => <label className="field">Code from the email<input ref={field as React.RefObject<HTMLInputElement>} name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="6 digits" autoFocus /></label>;

/** Confirm the address, or move the account to another one. */
function EmailBox({ email, verified, note, close }: { email: string; verified: boolean; note: (s: string) => void; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null), code = useRef<HTMLInputElement>(null), to = useRef<HTMLInputElement>(null), pw = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"start" | "verify" | "new" | "newcode">("start"), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [sentTo, setSentTo] = useState("");
  useEffect(() => { const d = box.current!; if (!d.open) d.showModal(); }, []);
  const run = async (f: () => Promise<string>, then: () => void) => { setErr(""); setBusy(true); const e = await f(); setBusy(false); if (e) setErr(e); else then(); };
  const askVerify = () => run(sendVerify, () => { setSentTo(email); setStep("verify"); });
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return;
    if (step === "new") { const mail = to.current!.value.trim(); return void run(() => sendNewEmail(mail, pw.current!.value), () => { setSentTo(mail); setStep("newcode"); }); }
    const c = code.current!.value.replace(/\s/g, ""); if (!/^\d{6}$/.test(c)) return setErr("The code has 6 digits.");
    void run(() => (step === "verify" ? verify(c) : confirmNewEmail(c)), () => { note(step === "verify" ? "Your email is confirmed" : "Your email was changed"); close(); });
  };
  return (<dialog ref={box} className="vok ebox" aria-labelledby="ebt" onCancel={e => { e.preventDefault(); close(); }}>
    <h2 id="ebt">{step === "new" || step === "newcode" ? "Change your email" : "Your email"}</h2>
    {step === "start" ? <>
      <p><b>{email}</b><br />{verified ? "Confirmed. If you forget your password, we send a code here." : "Not confirmed yet. Confirm it, so you can get back in if you forget your password."}</p>
      {err && <p className="err" role="alert">{err}</p>}
      <div>{!verified && <button type="button" className="btn primary" disabled={busy} onClick={askVerify}>{busy ? "Sending…" : "Send me a code"}</button>}{!verified && <button type="button" className="btn ghost" onClick={() => { setErr(""); setSentTo(email); setStep("verify"); }}>I have a code</button>}<button type="button" className="btn ghost" onClick={() => { setErr(""); setStep("new"); }}>Change email</button><button type="button" className="btn ghost" onClick={close}>Close</button></div>
    </> : <form onSubmit={submit} noValidate>
      {step === "new" ? <><p>We send a code to the new address. Nothing changes until you type it here.</p>
        <label className="field">New email<input ref={to} name="email" type="email" autoComplete="email" autoFocus /></label>
        <label className="field">Your password<input ref={pw} name="password" type="password" autoComplete="current-password" /></label></>
        : <><p>We sent a code to <b>{sentTo}</b>. It works for 15 minutes. Look in your spam folder too.</p><CodeField field={code} /></>}
      {err && <p className="err" role="alert">{err}</p>}
      <div><button className="btn primary" disabled={busy}>{busy ? "Please wait…" : step === "new" ? "Send the code" : "Confirm"}</button>{step === "verify" && <button type="button" className="btn ghost" disabled={busy} onClick={() => run(sendVerify, () => note("If the last code is older than a minute, a new one is on its way"))}>Send again</button>}<button type="button" className="btn ghost" onClick={close}>Cancel</button></div>
    </form>}
  </dialog>);
}

/** A new password, or the end of the account. Both ask for the password that is used now. */
function SafeBox({ what, email, note, close }: { what: "password" | "delete"; email: string; note: (s: string) => void; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null), old = useRef<HTMLInputElement>(null), next = useRef<HTMLInputElement>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [sure, setSure] = useState(false), del = what === "delete";
  useEffect(() => { const d = box.current!; if (!d.open) d.showModal(); }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return;
    if (!old.current!.value) return setErr("Type your password.");
    if (!del && next.current!.value.length < 8) return setErr("Use at least 8 characters for the new password.");
    setErr(""); setBusy(true); const m = del ? await deleteAccount(old.current!.value) : await changePassword(old.current!.value, next.current!.value);
    if (m) { setBusy(false); return setErr(m); }
    note(del ? "Your account is deleted" : "Your password was changed. Other devices are signed out."); close();
  };
  return (<dialog ref={box} className="vok ebox" aria-labelledby="sbt" onCancel={e => { e.preventDefault(); if (!busy) close(); }}>
    <h2 id="sbt">{del ? "Delete your account?" : "Change your password"}</h2>
    <form onSubmit={e => void submit(e)} noValidate>
      {del ? <p>This deletes <b>{email}</b>, all its projects and all backups. Links you sent to clients stop working. <b>Nobody can bring it back.</b> Download your projects first if you may need them.</p> : <p>This device stays signed in. All other devices are signed out.</p>}
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
      <label className="field">{del ? "Your password" : "Password you use now"}<input ref={old} name="old" type="password" autoComplete="current-password" autoFocus /></label>
      {!del && <label className="field">New password<input ref={next} name="new" type="password" autoComplete="new-password" placeholder="At least 8 characters" /></label>}
      {del && <label className="sure"><input type="checkbox" checked={sure} onChange={e => setSure(e.target.checked)} /> Delete everything for ever</label>}
      {err && <p className="err" role="alert">{err}</p>}
      <div><button className={"btn " + (del ? "danger" : "primary")} disabled={busy || (del && !sure)}>{busy ? "Please wait…" : del ? "Delete my account" : "Save the new password"}</button><button type="button" className="btn ghost" disabled={busy} onClick={close}>Cancel</button></div>
    </form>
  </dialog>);
}

/** Signed-in account button: shows who is signed in, links to projects, and signs out. */
export default function Account({ email, verified, note, onProjects, onSignOut, compact }: { email: string; verified: boolean; note: (s: string) => void; onProjects?: () => void; onSignOut: () => void; compact?: boolean }) {
  const initial = (email[0] ?? "?").toUpperCase(), mail = useMail(), [open, setOpen] = useState(false), [safe, setSafe] = useState<"password" | "delete" | null>(null);
  return (<><details className="exp acctm">
    <summary aria-label={"Account: " + email} title={email}><span className="avatar">{initial}</span>{!compact && <span className="aname">{email.split("@")[0]}</span>}</summary>
    <div className="menu" onClick={e => e.currentTarget.parentElement?.removeAttribute("open")}>
      <div className="mhd"><User /><span><small>Signed in as</small><b>{email}</b></span></div>
      {onProjects && <button onClick={onProjects}><Folder /> Dashboard</button>}
      {mail && <button data-acct onClick={() => setOpen(true)}>{verified ? "Change email" : "Confirm email"}</button>}
      <button onClick={() => setSafe("password")}>Change password</button>
      {askedBefore() && <button onClick={() => { askAgain(); note("You will be asked again before a file or a recording goes to the AI"); }}>Ask me again before AI reads files</button>}
      <button className="danger" onClick={onSignOut}>Sign out</button>
      <button className="danger" onClick={() => setSafe("delete")}>Delete account</button>
    </div>
  </details>{open && <EmailBox email={email} verified={verified} note={note} close={() => setOpen(false)} />}{safe && <SafeBox what={safe} email={email} note={note} close={() => setSafe(null)} />}</>);
}
