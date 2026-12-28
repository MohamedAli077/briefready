import type { ReactNode } from "react";
import { Bars, Folder, Info, Moon, Sun, User } from "./icons";

/** The slim left rail shared by the dashboard and the project screens. */
export default function Rail({ active, onHome, onClients, onMoney, onNew, onScore, onTour, theme, toggleTheme, account, onSignIn }: {
  active: "clients" | "money" | "project" | "score"; onHome?: () => void; /** Only for someone who is signed in. */ onClients?: () => void; onMoney?: () => void; onNew: () => void; onScore?: () => void; onTour?: () => void;
  theme: "light" | "dark"; toggleTheme: () => void; account?: ReactNode; onSignIn?: () => void;
}) {
  return (<nav className="irail" aria-label="Main">
    <button className="ilogo" title="BriefReady home" aria-label="BriefReady home" onClick={onHome ?? onClients}>B</button>
    {onClients && <button className={"ir" + (active === "clients" ? " on" : "")} title="Clients" aria-label="Clients" onClick={onClients}><Folder /><small>Clients</small></button>}
    {onMoney && <button className={"ir" + (active === "money" ? " on" : "")} title="Finances" aria-label="Finances" onClick={onMoney}><Bars /><small>Finances</small></button>}
    <button className="ir" title="New review" aria-label="New review" onClick={onNew}><span className="pl" aria-hidden="true">+</span><small>New</small></button>
    {onScore && <button className={"ir rscore" + (active === "score" ? " on" : "")} title="How the score works" aria-label="How the score works" onClick={onScore}><Info /><small>Score</small></button>}
    {onTour && <button className="ir" title="Take the tour, about 90 seconds" aria-label="Take the tour, about 90 seconds" onClick={onTour}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" /></svg><small>Tour</small></button>}
    <span className="sp" />
    <button className="ir" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} title={theme === "dark" ? "Light mode" : "Dark mode"}>{theme === "dark" ? <Sun /> : <Moon />}<small>{theme === "dark" ? "Light" : "Dark"}</small></button>
    {account ?? <button className="ir" title="Sign in" aria-label="Sign in" onClick={onSignIn}><User /><small>Sign in</small></button>}
  </nav>);
}
