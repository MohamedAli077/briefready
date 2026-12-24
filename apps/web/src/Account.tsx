import { Folder, User } from "./icons";

/** Signed-in account button: shows who is signed in, links to projects, and signs out. */
export default function Account({ email, onProjects, onSignOut, compact }: { email: string; onProjects?: () => void; onSignOut: () => void; compact?: boolean }) {
  const initial = (email[0] ?? "?").toUpperCase();
  return (<details className="exp acctm">
    <summary aria-label={"Account: " + email} title={email}><span className="avatar">{initial}</span>{!compact && <span className="aname">{email.split("@")[0]}</span>}</summary>
    <div className="menu" onClick={e => e.currentTarget.parentElement?.removeAttribute("open")}>
      <div className="mhd"><User /><span><small>Signed in as</small><b>{email}</b></span></div>
      {onProjects && <button onClick={onProjects}><Folder /> Dashboard</button>}
      <button className="danger" onClick={onSignOut}>Sign out</button>
    </div>
  </details>);
}
