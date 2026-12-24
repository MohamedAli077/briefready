import { Component, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { warmUp } from "./api";
import ClientPage from "./approval/ClientPage";
import { clientToken } from "./approval/links";
import "@fontsource-variable/hanken-grotesk";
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
// A client opening an approval link gets only the agreement page, never the app.
const token = clientToken(location.hash);
if (token) document.documentElement.dataset.theme = "light";
window.addEventListener("hashchange", () => { if (clientToken(location.hash) !== token) location.reload(); });
createRoot(document.getElementById("root")!).render(<Boundary>{token ? <ClientPage token={token} /> : <App />}</Boundary>);
