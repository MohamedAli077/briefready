import { Component, lazy, Suspense, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { warmUp } from "./api";
import { clientToken } from "./approval/links";
import { askToken } from "./asks/links";
import { isDemoLink } from "./demolinks";
import "@fontsource-variable/hanken-grotesk";
import "./tokens.css";
import "./styles.css";
import "./read-ask.css";
import "./approve-extra.css";
import "./polish.css";
import "./visuals/visuals.css";
import "./tour/tour.css";
import "./vivid.css";
import "./refine.css";
import "./chat.css";
import "./simple.css";
import "./client.css";
import "./deal/deal.css";
import "./finances.css";
import "./landing/landing.css";
import "./usable.css";
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed
      ? <main style={{ maxWidth: 560, margin: "15vh auto", padding: 24, fontFamily: "system-ui" }}><h1>Something went wrong</h1><p>The page hit an unexpected error. Reload to start again. Your saved projects are kept in this browser.</p><button onClick={() => location.reload()}>Reload</button></main>
      : this.props.children;
  }
}
warmUp();
// A client opening a link gets only the page made for them, never the app.
const token = clientToken(location.hash), questions = askToken(location.hash);
// Only the page that is needed is downloaded, so a link opens faster on a phone.
const Page = questions ? lazy(() => import("./asks/AskPage")) : token ? lazy(() => import("./approval/ClientPage")) : lazy(() => import("./App"));
if (token || questions) document.documentElement.dataset.theme = "light";
window.addEventListener("hashchange", () => { if (clientToken(location.hash) !== token || askToken(location.hash) !== questions) location.reload(); });
createRoot(document.getElementById("root")!).render(<Boundary><Suspense fallback={null}>{isDemoLink(questions ?? token ?? "") && <p className="demonote" lang="en">Demo. You are the client now. Your answer goes back to the other tab, and nowhere else.</p>}<Page token={questions ?? token ?? ""} /></Suspense></Boundary>);
