import type { ReactNode } from "react";
import { Folder, Info, Moon, Sun, User } from "./icons";

/** The slim left rail shared by the dashboard and the project screens. */
export default function Rail({ active, onHome, onClients, onNew, onAbout, onScore, onTour, theme, toggleTheme, account, onSignIn }: {
  active: "clients" | "project" | "score"; onHome?: () => void; onClients: () => void; onNew: () => void; onAbout?: () => void; onScore?: () => void; onTour?: () => void;
  theme: "light" | "dark"; toggleTheme: () => void; account?: ReactNode; onSignIn?: () => void;
}) {
  return (<nav className="irail" aria-label="Main">
    <button className="ilogo" title="BriefReady home" aria-label="BriefReady home" onClick={onHome ?? onClients}>b</button>
    <button className={"ir" + (active === "clients" ? " on" : "")} title="Clients" aria-label="Clients" onClick={onClients}><Folder /><small>Clients</small></button>
    <button className="ir" title="New review" aria-label="New review" onClick={onNew}><span className="pl" aria-hidden="true">+</span><small>New</small></button>
    {onScore && <button className={"ir" + (active === "score" ? " on" : "")} title="How the score works" aria-label="How the score works" onClick={onScore}><Info /><small>Score</small></button>}
    {onAbout && <button className="ir" title="How it works" aria-label="How it works" onClick={onAbout}><Info /><small>How it works</small></button>}
    {onTour && <button className="ir" title="Take the 60-second tour" aria-label="Take the 60-second tour" onClick={onTour}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" /></svg><small>Tour</small></button>}
    <span className="sp" />
    <button className="ir" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"}>{theme === "dark" ? <Sun /> : <Moon />}<small>{theme === "dark" ? "Light" : "Dark"}</small></button>
    {account ?? <button className="ir" title="Sign in" aria-label="Sign in" onClick={onSignIn}><User /><small>Sign in</small></button>}
  </nav>);
}
