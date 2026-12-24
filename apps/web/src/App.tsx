import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyze, questionsFor, readiness, TYPES, weightItems, type Score } from "./analyze";
import { API_URL, analyzeRemote } from "./api";
import { checkEvidence } from "./evidence";
import { covers, type Change } from "./change";
import { isConflict, SEP, STATUS_WORD } from "./details";
import { applyCorrections, carryOver, corrections, diffReqs, mergeAi, type StatusChange } from "./merge";
import { parseChat, isChat, clientText, guessMe, type ChatMsg, type Span } from "./chat";
import { DEVICE, DRAFTS, saveDraft, touched, contentOf, listProjects, saveProject, replaceProjects, deleteProject, newId, getSettings, setSettings, exportProjects, importProjects, setScope, pendingIds, reconcile, type Project, type Signed } from "./store";
import { dropSave, flushSaves, onSync, queueSave, retrySaves, type SyncState } from "./sync";
import { cloudList, cloudSave, cloudDelete, onSession, signedIn, signOut, type Session } from "./cloud";
import Tabs from "./Tabs";
import Auth from "./Auth";
import Projects from "./Projects";
import Account from "./Account";
import Rail from "./Rail";
import Resume from "./Resume";
import Stairs from "./visuals/Stairs";
import Life from "./visuals/Life";
import Threads from "./visuals/Threads";
import Tour from "./tour/Tour";
import { STOPS } from "./tour/stops";
import LinkPanel from "./approval/LinkPanel";
import { agreementOf } from "./approval/agreement";
import { createLink, failed, readLink, when, withdrawLink, type ApprovalLink } from "./approval/links";
import { appHash, parseRoute, projectHash, useTyping, type Route } from "./route";
import ReadView from "./Read";
import AskView from "./Ask";
import Approve from "./Approve";
import Extra from "./Extra";
import { askFor } from "./questions";
import VoiceTools from "./VoiceTools";
import { projectName, looksLikeSentence } from "./names";
import { scopeHistory, type Step } from "./history";
import { assumptionsFrom, signoffText, buildBrief, checklistFrom, questionsText } from "./brief";
import { REPLIES, SAMPLES } from "./data";
import Landing from "./Landing";
import type { Question, Requirement, Status } from "./types";

const MAX = 20000;
type Tab = "review" | "brief" | "checklist" | "questions" | "signoff" | "scope" | "history" | "loop" | "limits";
type StepDef = { label: string; short: string; desc: string; tabs: [Tab, string][] };
/** The workspace follows the freelancer's real order of work: understand, ask, agree, then guard the scope. */
const STEPS: StepDef[] = [
  { label: "Read the request", short: "Read", desc: "What is clear, vague, missing", tabs: [["review", ""]] },
  { label: "Ask the client", short: "Ask", desc: "Send questions, add the reply", tabs: [["questions", ""], ["loop", ""]] },
  { label: "Get approval", short: "Approve", desc: "Final brief and the client’s yes", tabs: [["brief", ""], ["checklist", ""], ["signoff", ""]] },
  { label: "Catch extra work", short: "Extra work", desc: "Check new requests", tabs: [["scope", ""], ["history", ""]] },
];
interface Snapshot { label: string; reqs: Requirement[]; replies: string[]; removed: string[]; signed?: Signed; baseline: Requirement[] | null; scoreFrom: number | null }
const stamp = () => new Date().toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
/** The findings as the user last saw them. Older projects only stored them once approved. */
export const savedReqs = (p: Project) => p.reqs ?? (p.signed?.reqs?.length ? p.signed.reqs : undefined);
const PARTS = { read: "open" as "open" | "agreed" | "message" | "map", ask: "pick" as "pick" | "own" | "send" | "reply", approve: "card" as "card" | "send" | "brief" | "list", extra: "new" as "new" | "story" | "history" };
const tabOf = (step: string): Tab => (step === "score" ? "limits" : STEPS[+step - 1].tabs[0][0]);
const stepOf = (t: Tab) => STEPS.findIndex(s => s.tabs.some(x => x[0] === t));

function download(name: string, body: string, mime: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: mime })); a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
function copy(t: string, note: (s: string) => void) {
  navigator.clipboard?.writeText(t).then(() => note("Copied"), () => note("Copy failed. Select the text and copy it manually."));
}

/** Home is the start page, or the client list when signed in. "clients" is that list for someone without an account. */
const viewOf = (hash: string) => (hash === "#about" ? "about" : hash === "#clients" ? "clients" : "home") as "home" | "about" | "clients";

export default function App() {
  const [typed, setTyped] = useTyping("request"); // kept only while the user is still writing it
  const [draft, setDraft] = useState(typed);
  const [me, setMe] = useState("");
  const [chat, setChat] = useState<{ msgs: ChatMsg[]; spans: Span[]; me: string } | null>(null);
  const [exclude, setExclude] = useState<string[]>([]);
  const [from, setFrom] = useState("");
  const [pid, setPid] = useState("");
  const [pname, setPname] = useState("");
  const [raw, setRaw] = useState("");
  const [signed, setSigned] = useState<Signed | undefined>();
  const [yourName, setYourName] = useState(() => getSettings().yourName);
  const [projects, setProjects] = useState<Project[]>([]);
  const [session, setSession] = useState<Session | null>(signedIn);
  const [authFor, setAuthFor] = useState<string | null>(() => (location.hash === "#signin" ? "" : null));
  const [view, setView] = useState<"home" | "about" | "clients">(() => viewOf(location.hash));
  /** The project named in the address when the page loaded. Opened once the account, if any, is ready. */
  const [wanted, setWanted] = useState<Route | null>(() => parseRoute(location.hash));
  /** The small tab open inside each step. */
  const [parts, setParts] = useState(PARTS);
  const setPart = (p: Partial<typeof PARTS>) => setParts(x => ({ ...x, ...p }));
  const [asked, setAsked] = useState<Change[]>([]); // what the message in step 4 asks for
  const [approval, setApproval] = useState<ApprovalLink | undefined>();
  const [tour, setTour] = useState<number | null>(null);
  const [hideResume, setHideResume] = useState(false);
  const [load, setLoad] = useState<"loading" | "ready" | "error">("loading");
  /** Projects made on this device while signed out. They are added to an account only when the user asks. */
  const [device, setDevice] = useState<Project[]>(() => listProjects(DEVICE));
  const [sync, setSync] = useState<SyncState>("saved");
  const [original, setOriginal] = useState("");
  const [replies, setReplies] = useState<string[]>([]);
  const [reqs, setReqs] = useState<Requirement[]>([]);
  const [type, setType] = useState("website");
  const [tab, setTab] = useState<Tab>("review");
  const [active, setActive] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; undo?: boolean } | null>(null);
  /** The findings before the last reply. "What changed" is worked out from this and the current findings. */
  const [baseline, setBaseline] = useState<Requirement[] | null>(null);
  const [removed, setRemoved] = useState<string[]>([]);
  const [undos, setUndos] = useState<Snapshot[]>([]);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [qEdits, setQEdits] = useState<Record<string, string>>({});
  const [qGone, setQGone] = useState<Set<string>>(new Set());
  const [extraQs, setExtraQs] = useState<Question[]>([]);
  const [signEdit, setSignEdit] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">(() => (window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  const [typeOv, setTypeOv] = useState<string | undefined>();
  const [msgEdit, setMsgEdit] = useState<string | null>(null);
  const [injection, setInjection] = useState(false);
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [aiNote, setAiNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [scoreFrom, setScoreFrom] = useState<number | null>(null);
  /** Where the open project is kept. Demos and projects started while signed out never enter an account silently. */
  const [home, setHome] = useState<"account" | "device" | "none">("device");
  const pidRef = useRef("");
  const tourPid = useRef(""); // the tour's project, thrown away on leaving it
  const goneRef = useRef<string[]>([]); // current "removed" list, for answers that arrive later
  const undoRef = useRef<() => void>(() => undefined);
  const uid = useRef("");            // account whose projects are loaded
  const saveOnSignIn = useRef(false); // the user signed in to keep the open project
  const runId = useRef(0);           // only the newest AI request may change the findings
  const savedAs = useRef<string | null>(null); // content already stored; null right after opening
  document.documentElement.dataset.theme = theme;

  const full = original + replies.map(r => SEP + r).join("");
  const started = original !== "";
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();
  const note = (text: string, undo = false) => { clearTimeout(toastTimer.current); setToast({ text, undo }); toastTimer.current = setTimeout(() => setToast(null), undo ? 7000 : 3500); };

  /** Remembers the state before an action so it can be undone. */
  const remember = (label: string) => setUndos(u => [...u, { label, reqs, replies, removed, signed, baseline, scoreFrom }].slice(-30));
  function undo() {
    const last = undos[undos.length - 1]; if (!last) return;
    stopAi();
    setReqs(last.reqs); setReplies(last.replies); setRemoved(last.removed); setSigned(last.signed); setBaseline(last.baseline); setScoreFrom(last.scoreFrom);
    setUndos(u => u.slice(0, -1)); note("Undone: " + last.label.toLowerCase());
  }
  /** Ignores an AI answer that is still on its way, so it cannot overwrite something newer. */
  const stopAi = () => { runId.current++; setBusy(false); };
  /** A change the user makes to the findings themselves. */
  const editReqs = (label: string, f: (rs: Requirement[]) => Requirement[], gone?: string) => { remember(label); setReqs(f); if (gone) setRemoved(r => [...r, gone]); note(label, true); };

  /** Loads the account's projects and merges anything this device has not sent yet. */
  async function loadCloud(id: string) {
    setLoad("loading"); setProjects([]);
    const list = await cloudList();
    if (uid.current !== id) return;
    const local = listProjects(id);
    if (list === null) { setProjects(local); setLoad("error"); return; }
    const m = reconcile(list, local, pendingIds(id));
    replaceProjects(m.list, id); setProjects(m.list); setLoad("ready");
    m.push.forEach(queueSave);
  }
  useEffect(() => {
    onSync(setSync);
    const enter = (s: Session) => {
      setSession(s);
      if (uid.current === s.user.id) return;
      uid.current = s.user.id; setScope(s.user.id); setAuthFor(null); setView("home");
      if (saveOnSignIn.current) { saveOnSignIn.current = false; savedAs.current = ""; setHome("account"); deleteProject(pidRef.current, DRAFTS); deleteProject(pidRef.current, DEVICE); }
      setDevice(listProjects(DEVICE));
      setTimeout(() => void loadCloud(s.user.id), 0);
    };
    const stop = onSession(s => {
      if (s) return enter(s);
      uid.current = ""; setSession(null); setScope(DEVICE); setProjects([]); setLoad("loading"); setView("home"); reset(); note("Signed out");
    });
    const leave = () => { void flushSaves(); };
    window.addEventListener("pagehide", leave);
    return () => { stop(); window.removeEventListener("pagehide", leave); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const leaveAccount = async () => { await flushSaves(); await signOut(); };
  async function addDevice(ids: string[]) {
    let n = 0;
    for (const p of listProjects(DEVICE).filter(x => ids.includes(x.id))) if (await cloudSave(p)) { saveProject(p); deleteProject(p.id, DEVICE); n++; }
    setProjects(listProjects()); setDevice(listProjects(DEVICE));
    note(n === ids.length ? `${n} project${n === 1 ? "" : "s"} added to your account` : `${n} of ${ids.length} added. The rest are still on this device.`);
  }
  const askSignIn = (reason = "", keepOpen = false) => { saveOnSignIn.current = keepOpen; setAuthFor(reason); };
  const keepOpenProject = () => { savedAs.current = ""; setHome(session ? "account" : "device"); if (session && home === "device") deleteProject(pid, DEVICE); if (home === "none") deleteProject(pid, DRAFTS); note(session ? "Saved to your account" : "Saved on this device"); };

  const offsetOf = (text: string, rs: string[]) => text.length + (rs.length ? SEP.length - 1 : 0);
  const combine = (text: string, rs: string[]) => text + rs.map(r => SEP + r).join("");
  /**
   * Reads the text with the built-in rules straight away, then lets the AI add to it.
   * The AI answer is dropped if anything newer happened, and it is merged under the user's own decisions.
   */
  function run(text: string, rs: string[], ty: string | undefined, prev: Requirement[] = [], gone: string[] = [], ai = true) {
    const a = analyze(combine(text, rs), offsetOf(text, rs), ty);
    const next = carryOver(prev, a.reqs, gone);
    setInjection(a.injection); setOriginal(text); setReplies(rs); setReqs(next); setType(a.projectType);
    if (ai) askAi(text, rs, ty, a.reqs, a.projectType, a.injection); else { stopAi(); setAiNote(""); }
    return { reqs: next, projectType: a.projectType };
  }
  function askAi(text: string, rs: string[], ty: string | undefined, rules: Requirement[], projectType: string, injected: boolean) {
    if (!API_URL) return;
    const id = ++runId.current; setBusy(true);
    analyzeRemote(combine(text, rs), offsetOf(text, rs), ty).then(res => {
      if (id !== runId.current) return;
      setBusy(false);
      if (res && "reqs" in res) {
        const keys = new Set(weightItems(projectType).map(d => d.key));
        setReqs(cur => carryOver(cur, mergeAi(rules, res.reqs, keys), goneRef.current, false));
        setInjection(res.injection || injected); setAiNote("ok:" + res.provider);
      } else { setAiNote("off:" + (res?.error ?? "")); console.warn("[BriefReady] AI unavailable:", res?.error); }
    });
  }
  function recheck() {
    const a = analyze(full, offsetOf(original, replies), typeOv);
    remember("Checked again with AI"); askAi(original, replies, typeOv, a.reqs, a.projectType, a.injection);
  }
  /** Turns the pasted text or chat export into the client text. Returns null (with a message) if unusable. */
  function prepare(input: string, who0: string, ex: string[], fr: string): string | null {
    let t = input.trim();
    if (t.length < 8) { note("Paste a client message first."); return null; }
    if (isChat(t)) {
      const msgs = parseChat(t); const who = who0 && msgs.some(m => m.sender === who0) ? who0 : guessMe(msgs);
      const ct = clientText(msgs, { me: who, exclude: ex, from: fr, max: MAX });
      if (!ct.count) { note("No client messages found. Check which name is you."); return null; }
      setChat({ msgs, spans: ct.spans, me: who });
      if (ct.dropped) note(`Chat is long: using the latest ${ct.count} client messages. Pick a start date to choose others.`);
      t = ct.text;
    } else setChat(null);
    return t;
  }
  /** Clears everything that belongs to the project on screen. */
  function clearWork() { stopAi(); setDone(new Set()); setQEdits({}); setQGone(new Set()); setExtraQs([]); setBaseline(null); setRemoved([]); setUndos([]); setScoreFrom(null); setMsgEdit(null); setSignEdit(null); setApproval(undefined); setAsked([]); setAiNote(""); setTab("review"); setParts(PARTS); setActive(null); }
  function openProject(id: string, step: string = "1"): boolean {
    // This device's copy is always the newest one, because every edit is written here first.
    const mine = session ? listProjects().find(x => x.id === id) ?? projects.find(x => x.id === id) : undefined;
    const here = mine ? undefined : listProjects(DEVICE).find(x => x.id === id);
    const p = mine ?? here ?? listProjects(DRAFTS).find(x => x.id === id);
    if (!p) { note(session ? "That project was not found." : "Sign in to open that project."); return false; }
    const t = prepare(p.raw, p.me, p.exclude, p.from); if (t === null) return false;
    clearWork(); setTab(tabOf(step));
    setDraft(p.raw); setRaw(p.raw); setMe(p.me); setExclude(p.exclude); setFrom(p.from); setWeights(p.weights); setSigned(p.signed);
    setPid(p.id); setPname(p.name); setTypeOv(p.typeOv); setRemoved(p.removed ?? []); setDone(new Set(p.done ?? []));
    setApproval(p.approval);
    if (p.asks) { setExtraQs(p.asks.extra); setQGone(new Set(p.asks.gone)); setQEdits(p.asks.edits); setMsgEdit(p.asks.msg); }
    // Opening only shows what was saved. Nothing is re-read or written until the user changes something.
    savedAs.current = null; setHome(mine ? "account" : here ? "device" : "none");
    const a = run(t, p.replies, p.typeOv, [], [], false);
    setReqs(savedReqs(p) ?? a.reqs);
    if (looksLikeSentence(p.name)) { const cm = isChat(p.raw) ? parseChat(p.raw) : null; setPname(projectName(t, a.projectType, cm ? cm.find(m => m.sender !== (p.me || guessMe(cm)))?.sender?.replace(/\s+(client|customer)$/i, "") : undefined)); }
    window.scrollTo(0, 0);
    return true;
  }
  function start(input: string = draft, ai = true, keep = true) {
    const t = prepare(input, me, exclude, from); if (t === null) return;
    if (t.length > MAX) return note("That message is over 20,000 characters. Paste only the relevant part.");
    const cm = isChat(input) ? parseChat(input) : null;
    const client = cm ? cm.find(m => m.sender !== (me || guessMe(cm)))?.sender?.replace(/\s+(client|customer)$/i, "") : undefined;
    try {
      clearWork(); setRaw(input.trim()); setPid(newId()); setSigned(undefined); setWeights({}); setTypeOv(undefined);
      savedAs.current = ""; setHome(!keep ? "none" : session ? "account" : "device");
      const a = run(t, [], undefined, [], [], ai);
      setPname(projectName(t, a.projectType, client)); window.scrollTo(0, 0);
    } catch { note("The analysis failed. Your text is kept, so try again."); }
  }
  function changeType(t: string) { remember("Changed the project type"); setTypeOv(t); setExtraQs(x => x.filter(q => q.id.startsWith("O-"))); run(original, replies, t, reqs.filter(r => r.manual !== undefined), removed); note("Checked again as " + (TYPES.find(x => x[0] === t)?.[1] ?? t)); }
  function applyReply(reply: string, label = "Applied the reply", ai = true): Requirement[] | undefined {
    if (reply.trim().length < 4) { note("Paste the client’s reply first."); return; }
    remember(label); setScoreFrom(score.value); setBaseline(reqs);
    const a = run(original, [...replies, reply.trim()], typeOv, reqs, removed, ai);
    note(label, true);
    return a.reqs;
  }
  function reset() { clearWork(); setChat(null); setMe(""); setExclude([]); setFrom(""); setPid(""); setSigned(undefined); setOriginal(""); setReplies([]); setReqs([]); setDraft(""); }
  /** Back to the project list. Saves that are still waiting carry on in the background. */
  function goHome(to: "home" | "about" | "clients" = "home", keepMessage = false) { if (tourPid.current) { deleteProject(tourPid.current, DRAFTS); tourPid.current = ""; } reset(); if (!keepMessage) setToast(null); if (session) setProjects(listProjects()); setDevice(listProjects(DEVICE)); setHideResume(false); setView(to); window.scrollTo(0, 0); }
  function myProjects() { if (session) goHome(); else askSignIn("Sign in to see your projects."); }

  // The address follows the screen, and the screen follows the address when the user goes Back or Forward.
  const here = started ? projectHash(pid, tab === "limits" ? "score" : String(stepOf(tab) + 1)) : view === "about" ? "#about" : view === "clients" ? "#clients" : "";
  const goTo = (hash: string) => {
    if (hash === "#signin") { if (!session) setAuthFor(""); return; }
    const r = parseRoute(hash);
    if (!r) { if (started || view !== viewOf(hash)) goHome(viewOf(hash)); }
    else if (started && r.id === pid) setTab(tabOf(r.step));
    else if (!openProject(r.id, r.step)) { history.replaceState(null, "", location.pathname + location.search); goHome("home", true); }
  };
  // Watches for the client's answer while the project is open. What gets approved is what the client was shown.
  useEffect(() => {
    if (!started || !approval || approval.status !== "pending" || signed) return;
    let gone = false;
    const look = async () => {
      if (document.hidden) return;
      const r = await readLink(approval.token);
      if (gone || !r || failed(r) || r.status === "pending") return;
      setApproval({ ...approval, status: r.status, name: r.name ?? undefined, note: r.note ?? undefined });
      if (r.status === "yes") { remember("Approved the scope"); stopAi(); setSigned({ at: when(r.answered_at), reqs: approval.reqs, by: r.name ?? undefined }); note(`${r.name} said yes. The scope is locked.`); }
      if (r.status === "change") note(`${r.name} asked for a change. See step 3, Approve.`);
    };
    void look(); const t = setInterval(look, 4000);
    return () => { gone = true; clearInterval(t); };
  }, [started, approval, signed]); // eslint-disable-line react-hooks/exhaustive-deps
  const dropLink = () => { if (approval?.status === "pending") { void withdrawLink(approval.token, approval.key); setApproval({ ...approval, status: "withdrawn" }); } };
  async function makeLink(): Promise<string> {
    if (reqs.some(isConflict) && !confirm("The client gave conflicting answers that are still open. They will see this in the agreement. Make the link anyway?")) return "";
    const id = pid, old = approval, shown = reqs.map(r => ({ ...r }));
    const r = await createLink(agreementOf(shown, yourName, clientWho, pname));
    if (failed(r)) return r.error;
    if (pidRef.current !== id) { void withdrawLink(r.token, r.key); return ""; }
    if (old?.status === "pending") void withdrawLink(old.token, old.key);
    setApproval({ token: r.token, key: r.key, at: Date.now(), reqs: shown, status: "pending" });
    return "";
  }
  const linkStale = !!approval && JSON.stringify(approval.reqs.map(r => [r.text, r.status])) !== JSON.stringify(reqs.map(r => [r.text, r.status]));

  // The tour runs on the demo with the built-in rules only, so it is the same every time and needs no server.
  function startTour() { setExclude([]); setFrom(""); setMe(""); start(SAMPLES.find(x => x.label === "WhatsApp chat")!.text, false, false); setParts({ ...PARTS, read: "message" }); setTour(0); }
  function moveTour(to: number) {
    if (tour === null) return;
    const s = STOPS[to];
    if (to < tour) { if (STOPS[tour].act === "reply" || STOPS[tour].act === "approve") undo(); }
    else if (s.act === "reply") applyReply(REPLIES.ecommerce, "Applied the reply", false);
    else if (s.act === "approve") { remember("Approved the scope"); setSigned({ at: stamp(), reqs: reqs.map(r => ({ ...r })) }); }
    else if (s.act === "extra") { try { sessionStorage.setItem("briefready.typing.extra." + pid, CHANGE_SAMPLES.ecommerce); } catch { /* the box stays empty */ } }
    setToast(null); setPart(s.part ?? {}); setTab(tabOf(String(s.step))); setTour(to);
  }
  const goToRef = useRef(goTo); goToRef.current = goTo;
  useEffect(() => { const f = () => { setTour(null); goToRef.current(location.hash); }; window.addEventListener("popstate", f); return () => window.removeEventListener("popstate", f); }, []);
  useEffect(() => {
    if (authFor !== null || wanted || appHash(location.hash) === here) return;
    history.pushState(null, "", here || location.pathname + location.search);
  }, [here, authFor, wanted]);
  useEffect(() => {
    if (!wanted || (session && load === "loading")) return;
    setWanted(null); goToRef.current(projectHash(wanted.id, wanted.step));
  }, [wanted, session, load]);
  useEffect(() => { setTyped(started ? "" : draft); }, [started, draft]); // eslint-disable-line react-hooks/exhaustive-deps
  const unfinished = useMemo(() => (started ? [] : [...listProjects(DRAFTS).filter(touched), ...(session || view === "clients" ? [] : listProjects(DEVICE))].sort((a, b) => b.updated - a.updated)), [started, session, device, view]);
  const resume = !hideResume && <Resume items={unfinished} open={id => openProject(id)} hide={() => setHideResume(true)} />;

  const score = useMemo(() => readiness(reqs, type, weights), [reqs, type, weights]);
  const stepNow = stepOf(tab);
  useEffect(() => { if (started) window.scrollTo({ top: 0, behavior: "smooth" }); }, [stepNow, tab === "limits"]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!started || !pid) return;
    const p: Project = { id: pid, name: pname.trim() || "Untitled project", updated: Date.now(), score: score.value, raw, me: chat?.me ?? me, exclude, from, replies, typeOv, weights, signed, reqs, removed, done: [...done], asks: { extra: extraQs, gone: [...qGone], edits: qEdits, msg: msgEdit }, approval };
    const now = contentOf(p);
    if (savedAs.current === null) { savedAs.current = now; return; } // just opened: remember, do not write
    if (now === savedAs.current) return;
    savedAs.current = now;
    // A finished tour moves to the client list at the first change. Signed in, so does a project from this device. The tour's own steps do not count.
    if (session && home !== "account" && tour === null) { deleteProject(pid, home === "device" ? DEVICE : DRAFTS); setHome("account"); saveProject(p); queueSave(p); return; }
    if (home === "none") {
      if (tour !== null) { tourPid.current = pid; saveDraft(p); return; }
      deleteProject(pid, DRAFTS); setHome("device"); saveProject(p, DEVICE); return;
    }
    if (!saveProject(p, home === "device" ? DEVICE : undefined)) note("Could not save: browser storage is full or blocked.");
    if (home === "account" && session) queueSave(p);
  }, [started, pid, pname, raw, replies, typeOv, weights, signed, reqs, removed, done, extraQs, qGone, qEdits, msgEdit, approval, home, session]); // eslint-disable-line react-hooks/exhaustive-deps
  /** After approval the agreement shows exactly what the client approved, even if the findings are edited later. */
  const agreed = signed?.reqs ?? reqs;
  const drifted = !!signed && JSON.stringify(signed.reqs.map(r => [r.text, r.status])) !== JSON.stringify(reqs.map(r => [r.text, r.status]));
  const brief = buildBrief(agreed, TYPES.find(t => t[0] === type)?.[1] ?? type, signed?.at);
  const historySteps = useMemo((): Step[] => (chat ? chat.spans.map((sp): Step => ({ label: `${sp.msg.date}, ${sp.msg.time}  ${sp.msg.sender}`, text: sp.msg.text })).concat(replies.map((r, i) => ({ label: "Reply " + (i + 1), text: r, reply: true }))) : [{ label: "Original request", text: original }, ...replies.map((r, i) => ({ label: "Reply " + (i + 1), text: r, reply: true }))]), [chat, replies, original]);
  const changes = useMemo(() => (baseline ? diffReqs(baseline, reqs) : []), [baseline, reqs]);
  const checks = useMemo(() => Object.fromEntries(reqs.map(r => [r.id, checkEvidence(r, full)])), [reqs, full]);
  const checklist = useMemo(() => checklistFrom(agreed), [agreed]);
  /** Every candidate question: the standard ones for open decisions, plus ones added from Read or written by the user. */
  // Two different amounts from the client must always be settled, so that question is selected by default.
  const conflictQs: Question[] = useMemo(() => reqs.filter(isConflict).map(r => ({ id: "X-" + r.id, text: askFor(r), priority: 1, reqId: r.id, impact: "High" })), [reqs]);
  const allQs: Question[] = useMemo(() => [...[...questionsFor(reqs, type).filter(q => !reqs.some(r => isConflict(r) && r.weightKey && "Q-" + r.weightKey === q.id)), ...conflictQs, ...extraQs.filter(x => !conflictQs.some(c => c.id === x.id)).filter(x => !x.id.startsWith("O-") && reqs.some(r => r.id === x.reqId && r.status !== "Confirmed"))].sort((a, b) => a.priority - b.priority || (a.impact === "High" ? -1 : 0) - (b.impact === "High" ? -1 : 0)), ...extraQs.filter(x => x.id.startsWith("O-"))], [reqs, type, extraQs, conflictQs]);
  const qs: Question[] = useMemo(() => allQs.filter(q => !qGone.has(q.id)), [allQs, qGone]);
  /** A question belongs to an open point, or it is a standard one for this project type that has no finding yet. */
  const isStandard = (q: Question) => !q.id.startsWith("O-") && !reqs.some(r => r.status !== "Confirmed" && (r.id === q.reqId || "Q-" + r.weightKey === q.id));
  const unasked = reqs.filter(r => r.status !== "Confirmed" && !allQs.some(q => q.id === "Q-" + r.weightKey || q.id === "X-" + r.id || q.reqId === r.id));
  /** Ways today's rules would correct a project saved by an older version. Only applied when the user says so. */
  const fixes = useMemo(() => (busy || !original ? [] : corrections(reqs, analyze(full, offsetOf(original, replies), type).reqs, removed)), [busy, reqs, full, type, removed]); // eslint-disable-line react-hooks/exhaustive-deps
  const qidFor = (r: Requirement) => (r.weightKey && allQs.some(q => q.id === "Q-" + r.weightKey) ? "Q-" + r.weightKey : "X-" + r.id);
  const inQuestions = (r: Requirement) => { const id = qidFor(r); return allQs.some(q => q.id === id) && !qGone.has(id); };
  const toggleQ = (r: Requirement) => {
    const id = qidFor(r);
    if (!allQs.some(q => q.id === id)) { setExtraQs(x => [...x, { id, text: askFor(r), priority: r.status === "Unclear" ? 1 : 2, reqId: r.id, impact: r.status === "Unclear" ? "High" : "Medium" }]); setQGone(g => { const n = new Set(g); n.delete(id); return n; }); return; }
    setQGone(g => { const n = new Set(g); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };
  const skipQ = (r: Requirement) => { const id = qidFor(r); setQGone(g => new Set(g).add(id)); };
  const clientWho = chat?.msgs.find(m => m.sender !== chat.me)?.sender?.replace(/\s+(client|customer)$/i, "") ?? "the client";

  useEffect(() => {
    if (!started) return;
    const closeMenus = (e?: Event) => document.querySelectorAll("details.exp[open]").forEach(d => { if (!e || !(e.target as HTMLElement).closest?.("details.exp")) d.removeAttribute("open"); });
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (document.querySelector(".tour")) return;
      if (e.key === "Escape") closeMenus();
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z" && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) { e.preventDefault(); undoRef.current(); return; }
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
      if (e.key === "Escape") { if (typing) t.blur(); else setActive(null); return; }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= STEPS.length) { setTab(STEPS[n - 1].tabs[0][0]); e.preventDefault(); }
    };
    window.addEventListener("keydown", h); window.addEventListener("click", closeMenus);
    return () => { window.removeEventListener("keydown", h); window.removeEventListener("click", closeMenus); };
  }, [started]);
  undoRef.current = undo; goneRef.current = removed; pidRef.current = pid;
  const closeAuth = useCallback(() => { saveOnSignIn.current = false; setAuthFor(null); }, []);
  const authDlg = authFor !== null && <Auth reason={authFor || undefined} onClose={closeAuth} />;
  const acct = session && <Account email={session.user.email ?? ""} onProjects={myProjects} onSignOut={leaveAccount} />;
  const toastEl = <div className="toastbox" role="status">{toast && <div className="toast">{toast.text}{toast.undo && undos.length > 0 && <button onClick={undo}>Undo</button>}</div>}</div>;
  const demo = () => { setMe(""); const t = SAMPLES.find(x => x.label === "WhatsApp chat")!.text; setDraft(t); setMe(""); setExclude([]); setFrom(""); start(t); };
  const composer = { draft, setDraft, start: () => start(), me, setMe, exclude, setExclude, from, setFrom, note, demo };
  const toggleTheme = () => setTheme(t => (t === "dark" ? "light" : "dark"));
  if (wanted && !started) return <div className="boot" role="status"><span className="mark">B</span>Opening your project…</div>;
  if (!started && (session ? view !== "about" : view === "clients") && !authDlg) return (<><Projects guest={!session} onHome={() => (session ? undefined : goHome())} onSignIn={() => askSignIn()} email={session?.user.email ?? ""} projects={session ? projects : device} load={session ? load : "ready"} retry={() => void loadCloud(uid.current)} onTour={startTour} resume={resume} open={id => void openProject(id)} composer={composer} theme={theme} toggleTheme={toggleTheme} onAbout={() => { setView("about"); window.scrollTo(0, 0); }}
    device={session ? device : []} addDevice={addDevice}
    remove={async p => { if (!confirm(`Delete “${p.name}”? This cannot be undone.`)) return; if (!session) { deleteProject(p.id, DEVICE); setDevice(listProjects(DEVICE)); return note("Project deleted"); } if (!(await cloudDelete(p.id))) return note("Could not delete it. Check your connection and try again."); dropSave(p.id); deleteProject(p.id); setProjects(ps => ps.filter(x => x.id !== p.id)); note("Project deleted"); }}
    signOut={leaveAccount}
    exportAll={() => download("briefready-projects.json", exportProjects(), "application/json")}
    importFile={async f => { if (!f) return; const r = importProjects(await f.text()); if (!r) return note("That file is not a BriefReady backup."); if (session) { r.restored.forEach(queueSave); setProjects(listProjects()); } else setDevice(listProjects(DEVICE)); note(r.restored.length ? `${r.restored.length} project${r.restored.length === 1 ? "" : "s"} restored.${r.kept ? ` ${r.kept} already here and newer, so kept.` : ""}` : r.kept ? "Everything in that backup is already here." : "That backup has no projects in it."); }} />{toastEl}</>);
  if (!started && authDlg) return <>{authDlg}{toastEl}</>; // nothing behind the sign-in page can take focus
  if (!started) return (<><Landing tour={startTour} resume={resume} draft={draft} setDraft={setDraft} start={() => start()} demo={demo} me={me} setMe={setMe} exclude={exclude} setExclude={setExclude} from={from} setFrom={setFrom} note={note} account={acct || null} onSignIn={() => askSignIn()} clients={session ? projects.length : device.length} onClients={() => goHome(session ? "home" : "clients")} theme={theme} toggleTheme={toggleTheme} />{authDlg}{toastEl}</>);

  return (
    <div className="app enter">
      <main className="ws wsx" data-step={tab === "limits" ? undefined : stepOf(tab) + 1} style={authDlg ? { visibility: "hidden" } : undefined}>
        <Rail onTour={startTour} active={tab === "limits" ? "score" : "project"} theme={theme} toggleTheme={() => setTheme(t => t === "dark" ? "light" : "dark")}
          onHome={() => goHome()} onClients={() => goHome(session ? "home" : "clients")}
          onNew={() => { goHome(); setTimeout(() => document.getElementById("try")?.scrollIntoView({ behavior: "smooth" }), 80); }}
          onScore={() => setTab(tab === "limits" ? "review" : "limits")}
          account={session ? <Account email={session.user.email ?? ""} onProjects={myProjects} onSignOut={leaveAccount} compact /> : undefined} onSignIn={() => askSignIn()} />
        <header className="ch">
          <div className="chtop">
            <span className="iav" aria-hidden="true">{(pname || "P")[0].toUpperCase()}</span>
            <div className="phn"><label className="vh" htmlFor="pname">Project name</label><input id="pname" value={pname} onChange={e => setPname(e.target.value)} title="Click to rename" />
              <small aria-live="polite">{home === "none" ? "Tour, not saved" : home === "device" ? <span className="savd">Saved on this device</span> : sync === "saving" ? "Saving…" : sync === "failed" ? "Not saved to your account yet" : <span className="savd">Saved</span>}
                {signed ? <>. Approved {signed.at}</> : null}{busy ? ". Reading with AI…" : aiNote.startsWith("off") ? ". AI is offline" : aiNote.startsWith("ok") ? ". Read by AI" : ""}</small></div>
            <button className="chscore" onClick={() => setTab("limits")} title="How the score works"><b>{score.value}%</b> ready</button>
            {home === "device" && !session ? <button className="rbtn" onClick={() => askSignIn("Sign in and this project is added to your account.", true)}>Sign in to back up</button>
              : home !== "account" ? <button className="rbtn" onClick={keepOpenProject}>{session ? "Save to my account" : "Save a copy"}</button>
              : sync === "failed" ? <button className="rbtn" onClick={() => void retrySaves(pendingIds())}>Try syncing again</button> : null}
            <details className="exp opts"><summary>Options</summary><div className="menu" onClick={e => { if ((e.target as HTMLElement).closest("button")) e.currentTarget.parentElement?.removeAttribute("open"); }}>
              <label className="optt" htmlFor="pt">Project type</label><select id="pt" value={type} onChange={e => changeType(e.target.value)}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              {undos.length > 0 && <button onClick={undo} title="Ctrl + Z">Undo: {undos[undos.length - 1].label.toLowerCase()}</button>}
              {API_URL && !busy && !aiNote.startsWith("ok") && <button onClick={recheck}>{aiNote ? "Try the AI again" : "Check again with AI"}</button>}
              {aiNote.startsWith("off") && !busy && <p>AI is offline, so built-in rules were used. {aiNote.slice(4)}</p>}
              <hr />
              <button onClick={() => copy(brief, note)}>Copy brief</button>
              <button onClick={() => copy(questionsText(qs.map(q => ({ ...q, text: qEdits[q.id] ?? q.text }))), note)}>Copy questions</button>
              <button onClick={() => download("brief.md", brief, "text/markdown")}>Download brief</button>
              <button onClick={() => download("analysis.json", JSON.stringify({ projectType: type, readiness: score.value, requirements: reqs, questions: qs }, null, 2), "application/json")}>Download data</button>
              <button onClick={() => { setTab("brief"); setTimeout(() => window.print(), 150); }}>Print or save as PDF</button></div></details>
          </div>
          <nav className="csteps" aria-label="Workflow steps">{STEPS.map((st, i) => { const cur = stepOf(tab) === i; return (
            <button key={st.label} className={"cstep" + (cur ? " on" : "")} aria-current={cur ? "step" : undefined} title={st.desc} onClick={() => setTab(st.tabs[0][0])}><em>{i + 1}</em>{st.short}{i === 1 && qs.length > 0 && <span>{qs.length}</span>}</button>); })}</nav>
        </header>
        <section className="main" aria-label="Analysis">
          <h1 className={tab === "limits" ? "lh" : "vh"}>{tab === "limits" ? "How the score works" : STEPS[stepOf(tab)]?.label}</h1>
          {injection && <p className="snote warn" role="alert">The message tried to give the tool instructions. They were ignored.</p>}
          {tab !== "limits" && tab !== "review" && stepOf(tab) !== 1 && <NextStep reqs={reqs} qs={qs.length} replies={replies.length} signed={!!signed} tab={tab} go={setTab} />}
          <div className="stepin" key={tab === "limits" ? "limits" : stepOf(tab)}>
          {tab === "review" && <Tabs label="Read" on={parts.read} pick={read => { setActive(null); setPart({ read }); }} items={[["open", "To ask", reqs.filter(r => r.status !== "Confirmed").length], ["agreed", "Agreed", reqs.filter(r => r.status === "Confirmed").length], ["message", "Message"], ["map", "Word map"]]} />}
          {tab === "review" && parts.read === "map" && <Threads full={full} originalLength={original.length} sep={SEP} spans={chat?.spans} who={clientWho} reqs={reqs} active={active} setActive={setActive} asked={inQuestions} ask={toggleQ} />}
          {tab === "review" && parts.read !== "map" && <ReadView view={parts.read} full={full} originalLength={original.length} sep={SEP} chatSpans={chat?.spans} who={clientWho} reqs={reqs} edit={editReqs} fixes={fixes} applyFixes={() => { stopAi(); editReqs("Corrected the saved findings", rs => applyCorrections(rs, fixes)); }} locked={!!signed} active={active} setActive={setActive} checks={checks} allQs={allQs} qGone={qGone} inQuestions={inQuestions} toggleQ={toggleQ} skipQ={skipQ} questions={qs.length} onAsk={() => { setPart({ ask: "pick" }); setTab("questions"); }} onAgreement={() => { setPart({ approve: "card" }); setTab("brief"); }} />}
          {stepOf(tab) === 1 && (<div className="pane flow">
            {(() => { const msg = msgEdit ?? `Hi${clientWho && clientWho !== "the client" ? " " + clientWho : ""}, thanks for your message! Before I send the quote, could you confirm a few things?\n\n${qs.map((q, i) => `${i + 1}. ${qEdits[q.id] ?? q.text}`).join("\n")}\n\nThanks!`; return (
              <AskView part={parts.ask} setPart={ask => setPart({ ask })} top={<Stairs open={tour !== null} reqs={reqs} type={type} weights={weights} questions={allQs} picked={id => !qGone.has(id)}
                pickOnly={ids => { setQGone(new Set(allQs.filter(q => !q.id.startsWith("O-") && !ids.includes(q.id)).map(q => q.id))); note("Only the two most useful questions are ticked" + (allQs.some(q => q.id.startsWith("O-")) ? ", plus your own" : "")); }}
                pickAll={() => { setQGone(new Set()); note("All questions are ticked"); }}
                focus={id => { const el = document.getElementById("q-" + id); el?.scrollIntoView({ behavior: "smooth", block: "center" }); el?.querySelector("textarea")?.focus({ preventScroll: true }); }} />} isStandard={isStandard} kind={TYPES.find(t => t[0] === type)?.[1] ?? type} unasked={unasked} askAll={() => unasked.forEach(toggleQ)} allQs={allQs} qGone={qGone} setQGone={setQGone} qEdits={qEdits} setQEdits={setQEdits} who={clientWho}
                addOwn={t => setExtraQs(x => [...x, { id: "O-" + Date.now().toString(36), text: t, priority: 2, reqId: "", impact: undefined }])}
                removeOwn={id => setExtraQs(x => x.filter(q => q.id !== id))}
                msg={msg} setMsg={setMsgEdit} resetMsg={() => setMsgEdit(null)} edited={msgEdit !== null}
                share={<Share text={msg} subject="A few questions about your project" note={note} />} />); })()}
            {parts.ask === "reply" && <section className="fs" id="reply"><h2>Paste the client’s reply</h2>
              <Loop key={pid} id={pid} type={type} note={note} replies={replies} changes={changes} onApply={applyReply} onReset={() => { remember("Removed all replies"); run(original, [], typeOv, reqs.filter(r => r.manual !== undefined && r.source !== "client_clarification"), removed); setBaseline(null); setScoreFrom(null); note("Removed all replies", true); }} score={score} from={scoreFrom} />
            </section>}
          </div>)}
          {stepOf(tab) === 2 && (() => { const smsg = signEdit ?? signoffText(agreed, assumptionsFrom(agreed)).replace(/^Hi!/, clientWho === "the client" ? "Hi!" : `Hi ${clientWho}!`); return (
            <Approve part={parts.approve} setPart={approve => setPart({ approve })} reqs={agreed} drifted={drifted} onAsk={() => setTab("questions")} onProof={() => { setPart({ read: "map" }); setTab("review"); }} who={clientWho} project={pname} kind={TYPES.find(t => t[0] === type)?.[1] ?? type} yourName={yourName} setYourName={n => { setYourName(n); setSettings({ yourName: n }); }}
              signedAt={signed?.at} signedBy={signed?.by}
              link={<LinkPanel key={approval?.token ?? "none"} link={approval} stale={linkStale} who={clientWho} project={pname} yourName={yourName} create={makeLink} withdraw={() => { dropLink(); note("Link cancelled"); }} note={note}
                useNote={t => { if (applyReply(t, "Applied the change request")) setTab("questions"); }} />}
              msg={smsg} setMsg={setSignEdit} resetMsg={() => setSignEdit(null)} edited={signEdit !== null}
              share={<Share text={smsg} subject="Please confirm the project scope" note={note} primary="Copy" />}
              onPrint={() => { setTimeout(() => window.print(), 100); }}
              onLock={() => { if (reqs.some(isConflict) && !confirm("The client gave conflicting answers that are still open. Lock the scope anyway?")) return; remember("Approved the scope"); stopAi(); dropLink(); setSigned({ at: stamp(), reqs: reqs.map(r => ({ ...r })) }); note("Scope approved and locked", true); }}
              onUnlock={() => { remember("Unlocked the scope"); setSigned(undefined); note("Unlocked. Get the client’s yes again when it is ready.", true); }}
              briefView={<BriefView text={brief} signedAt={signed?.at} />}
              checklist={signed ? <section className="fs"><h2>Deliverables checklist</h2><p className="hint">Tick each item as you deliver it.</p>
                {checklist.length === 0 ? <p className="empty">Nothing is confirmed yet.</p> :
                <ul className="check">{checklist.map(c => <li key={c.id}><label><input type="checkbox" checked={done.has(c.id)} onChange={() => setDone(s => { const n = new Set(s); n.has(c.id) ? n.delete(c.id) : n.add(c.id); return n; })} /><span>{c.text}</span></label></li>)}</ul>}
            </section> : null} />); })()}
          {stepOf(tab) === 3 && (<div className="pane flow wide">
            <Tabs label="Extra work" on={parts.extra} pick={extra => setPart({ extra })} items={[["new", "New request"], ["story", "Project story"], ["history", "What changed"]]} />
            {parts.extra === "new" && <Extra key={pid} id={pid} onAsked={setAsked} reqs={signed?.reqs ?? reqs} type={type} who={clientWho} signedAt={signed?.at} sample={CHANGE_SAMPLES[type] ?? CHANGE_SAMPLE}
              share={t => <Share text={t} subject="About the changes to your project" note={note} primary="Copy" />}
              onAccept={(m, extra, dropped) => {
              const base = applyReply(m, "Updated the approved scope", false); if (!base) return;
              const kept = base.filter(r => !dropped.some(d => r.status === "Confirmed" && r.text === d));
              const rs = [...kept, ...extra.filter(x => !kept.some(r => r.status === "Confirmed" && covers(r.text, x.text))).map((x, i) => ({ id: "X" + Date.now().toString(36) + i, category: "feature" as const, text: x.text, status: "Confirmed" as Status, why: "Added after the client agreed to the change.", source: "user_added" as const, manual: "|" + x.text.toLowerCase() }))];
              setReqs(rs);
              setSigned({ at: stamp(), reqs: rs.map(r => ({ ...r })) });
            }} />}
            {parts.extra === "story" && <Life steps={historySteps} type={type} weights={weights} score={signed ? readiness(signed.reqs, type, weights).value : score.value} signedAt={signed?.at} who={clientWho} asked={asked} />}
            {parts.extra === "history" && <History steps={historySteps} reqs={reqs} type={type} weights={weights} />}
          </div>)}
          {tab === "limits" && <Limits type={type} weights={weights} setWeights={setWeights} reqs={reqs} />}
          </div>
        </section>
      </main>
      <div className="printdoc" aria-hidden="true">
        <header><b>{pname || "Project brief"}</b><span>{yourName ? "Prepared by " + yourName + ". " : ""}{new Date().toLocaleDateString()}</span><span>{signed ? "Scope confirmed by the client on " + signed.at + "." : "Draft. Not yet confirmed by the client."}</span></header>
        <pre>{brief}</pre>
      </div>
      {authDlg}{toastEl}
      {tour !== null && <Tour at={tour} next={() => moveTour(tour + 1)} back={() => moveTour(tour - 1)} close={() => setTour(null)} tryOwn={() => { setTour(null); goHome(); setTimeout(() => document.getElementById("try")?.scrollIntoView({ behavior: "smooth" }), 80); }} />}
    </div>
  );
}


/** One row of ways to send a message: WhatsApp, Gmail, the default mail app, or copy. All open in a new tab. */
function Share({ text, subject, note, primary = "Copy message" }: { text: string; subject: string; note: (s: string) => void; primary?: string }) {
  const gmail = "https://mail.google.com/mail/?view=cm&fs=1&su=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text);
  return (<div className="share">
    <button className="btn primary" onClick={() => copy(text, note)}>{primary}</button>
    <a className="btn ghost" target="_blank" rel="noreferrer" href={"https://wa.me/?text=" + encodeURIComponent(text)}>WhatsApp</a>
    <a className="btn ghost" target="_blank" rel="noreferrer" href={gmail}>Gmail</a>
    <a className="btn ghost" href={"mailto:?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text)} onClick={() => setTimeout(() => note("If nothing opened, your computer has no mail app set up. Use Gmail or Copy."), 900)}>Email app</a>
  </div>);
}

/** Renders the plain-text brief as a readable document. */
function BriefView({ text, signedAt }: { text: string; signedAt?: string }) {
  const lines = text.split("\n").filter((l, i) => !(i < 2 && /^(STATUS|PROJECT BRIEF)/.test(l)));
  const out: JSX.Element[] = []; let list: string[] = [];
  const flush = (k: number) => { if (list.length) { out.push(<ul key={"u" + k}>{list.map((x, j) => <li key={j}>{tbc(x)}</li>)}</ul>); list = []; } };
  const tbc = (x: string) => { const m = x.match(/^(.*?)(To be confirmed)(.*)$/); return m ? <>{m[1]}<span className="tbc">to be confirmed</span>{m[3]}</> : x; };
  lines.forEach((l, i) => {
    if (/^- /.test(l)) { list.push(l.slice(2)); return; }
    flush(i);
    if (/^\d+\. /.test(l)) out.push(<h3 key={i}>{l.replace(/^\d+\.\s*/, "")}</h3>);
    else if (l.trim()) out.push(<p key={i}>{tbc(l)}</p>);
  });
  flush(-1);
  return <article className="bview"><span className={"bstat" + (signedAt ? " ok" : "")}>{signedAt ? "Approved by the client · " + signedAt : "Draft · not yet approved by the client"}</span>{out}</article>;
}


function NextStep({ reqs, qs, replies, signed, tab, go }: { reqs: Requirement[]; qs: number; replies: number; signed: boolean; tab: Tab; go: (t: Tab) => void }) {
  const open = reqs.filter(r => r.status !== "Confirmed").length;
  const [msg, btn, to]: [string, string, Tab] = signed ? ["Scope is approved and locked. When the client asks for more, check it in step 4, Extra work.", "Check a new request", "scope"]
    : open > 0 && replies === 0 ? [`${open} decision${open > 1 ? "s are" : " is"} still open. Send the client ${qs} question${qs === 1 ? "" : "s"} before you quote.`, "Prepare questions", "questions"]
    : open > 0 ? [`The client replied. ${open} decision${open > 1 ? "s are" : " is"} still open.`, "Ask again", "questions"]
    : ["Every key decision is confirmed. Send the sign-off message to lock the scope.", "Get approval", "brief"];
  if (stepOf(tab) === stepOf(to)) return null;
  return <div className="next" role="status"><span className="nd" aria-hidden="true" /><p><b>Next step.</b> {msg}</p><button className="btn primary sm" onClick={() => go(to)}>{btn}</button></div>;
}

function Loop({ id, type, replies, changes, onApply, onReset, score, from, note }: { id: string; note: (s: string) => void; from: number | null; replies: string[]; changes: StatusChange[]; onApply: (r: string) => void; onReset: () => void; type: string; score: { value: number; blockers: string[] } }) {
  const [r, setR] = useTyping("reply." + id);
  return (<div className="pane">
    {from !== null && <div className="ba"><span>Readiness</span><b>{from}%</b><i>→</i><b className="to">{score.value}%</b><em>{score.value >= from ? "+" : ""}{score.value - from} points</em></div>}
    <p className="hint">Paste the client’s answer. Decisions it settles become clear, with the new quote. Earlier evidence is kept, and nothing is invented for the rest.</p>
    <label htmlFor="rep" className="vh">Client reply</label>
    <textarea id="rep" onKeyDown={e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onApply(r); setR(""); } }} className="paste serif" rows={5} value={r} onChange={e => setR(e.target.value)} placeholder="Paste the client’s reply…" />
    <div className="row"><button className="btn primary" disabled={r.trim().length < 4} title={r.trim().length < 4 ? "Paste the client’s reply first" : undefined} onClick={() => { onApply(r); setR(""); }}>Apply reply</button>{REPLIES[type] && <button className="btn ghost" onClick={() => setR(REPLIES[type])}>Use sample reply</button>}<VoiceTools id="lv" note={note} onText={t => setR(x => (x ? x + "\n" : "") + t)} />{replies.length > 0 && <button className="btn ghost" onClick={onReset}>Remove all replies</button>}</div>
    {changes.length > 0 && (<div className="changes"><h3>What changed ({changes.length})</h3>
      <ul>{changes.map((c, i) => <li key={i}><span>{c.label}{c.before && <small> was {c.before.replace(/^[^:]+:\s*/, "")}</small>}</span><span className="arrow">{c.before ? <b className="unclear">Changed</b> : <><b className={c.from.toLowerCase()}>{STATUS_WORD[c.from]}</b> to <b className={c.to.toLowerCase()}>{STATUS_WORD[c.to]}</b></>}</span></li>)}</ul>
      <p className="hint">Readiness is now {score.value}%. {score.blockers.length ? `Still blocking: ${score.blockers.join(", ")}.` : "No blocking decisions remain."}</p></div>)}
    {replies.length === 0 && changes.length === 0 && <p className="empty">No client reply yet. Try the sample reply to see an update.</p>}
  </div>);
}

function Limits({ type, weights, setWeights, reqs }: { type: string; weights: Record<string, number>; setWeights: (w: Record<string, number>) => void; reqs: Requirement[] }) {
  const items = weightItems(type).filter(d => !(d.key === "gateway" && !reqs.some(r => /pay/i.test(r.text))));
  const rows = items.map(d => { const rs = reqs.filter(r => r.weightKey === d.key || (d.key === "menu" && r.weightKey === "content")); const st: Status = rs.some(r => r.status === "Confirmed") ? "Confirmed" : rs.some(r => r.status === "Unclear") ? "Unclear" : "Missing"; const w = weights[d.key] ?? d.weight; return { key: d.key, label: d.label, w, st, pts: w * (st === "Confirmed" ? 1 : st === "Unclear" ? 0.5 : 0) }; });
  const tot = rows.reduce((n, r) => n + r.w, 0), got = rows.reduce((n, r) => n + r.pts, 0);
  const pct = tot ? Math.round((got / tot) * 100) : 0;
  const L: [string, string][] = [
    ["It checks words, not intent", "Every quote is confirmed to be in the message, but a real quote can still be misread. Skim the Review step."],
    ["Voice notes can mishear", "Names and numbers in transcripts can be wrong. Check them before you quote."],
    ["A high score is not a contract", "It means the key decisions are answered, not that the price is right."],
  ];
  return (<div className="pane flow">
    <section className="fs"><h2><span className="fn">%</span>This project scores {pct}%</h2>
      <p className="hint">Each decision this kind of project needs has a weight. Said clearly counts in full, vague counts half, not mentioned counts zero. Same messages always give the same score.</p>
      <ul className="sbars">{rows.map(r => <li key={r.key}><span className="sl">{r.label}</span><span className="sbar"><i className={r.st.toLowerCase()} style={{ width: (r.w ? (r.pts / r.w) * 100 : 0) + "%" }} /></span><span className={"sst " + r.st.toLowerCase()}>{r.st === "Confirmed" ? "clear" : r.st === "Unclear" ? "vague" : "missing"}</span></li>)}</ul>
      <p className="scale"><span className="low">0–39 not ready to quote</span><span className="mid">40–74 needs answers</span><span className="ok">75+ nearly ready</span></p>
      <details className="fold"><summary>Change how much each decision matters</summary>
        <div className="wts">{items.map(d => <label key={d.key}>{d.label}<input type="range" min={0} max={20} value={weights[d.key] ?? d.weight} onChange={e => setWeights({ ...weights, [d.key]: +e.target.value })} /><b>{weights[d.key] ?? d.weight}</b></label>)}</div>
        {Object.keys(weights).length > 0 && <button className="btn ghost sm" onClick={() => setWeights({})}>Reset to defaults</button>}
      </details>
    </section>
    <section className="fs"><h2><span className="fn">!</span>Good to know</h2>
      <ul className="limits">{L.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}</ul></section>
  </div>);
}

const CHANGE_SAMPLES: Record<string, string> = {
  ecommerce: "Thanks! Can you also add a blog section and a wishlist? My budget is now ₹40,000 and I need it by 10 Jan 2027.",
  website: "Thanks! Can you also add an online ordering page? My budget is now ₹30,000 and I need it by 1 February 2027.",
  restaurant: "Thanks! Can you also add an online ordering page? My budget is now ₹30,000 and I need it by 1 February 2027.",
  logo: "Thanks! Can you also design a business card and a menu card? My budget is now ₹6,000 and I need it by 2 January 2027.",
};
const CHANGE_SAMPLE = CHANGE_SAMPLES.ecommerce;
const EV: Record<string, [string, string]> = { settled: ["Settled", "teal"], added: ["Added", "teal"], changed: ["Changed", "amber"], unclear: ["Unclear", "amber"], removed: ["Removed", "blue"] };
function History({ steps, reqs, type, weights }: { steps: Step[]; reqs: Requirement[]; type: string; weights: Record<string, number> }) {
  const vs = useMemo(() => scopeHistory(steps.filter(s => s.text.trim()), type, weights), [steps, type, weights]);
  const items = weightItems(type).filter(d => !(d.key === "gateway" && !reqs.some(r => /pay/i.test(r.text))));
  const rows = items.map(d => { const rs = reqs.filter(r => r.weightKey === d.key || (d.key === "menu" && r.weightKey === "content")); const st: Status = rs.some(r => r.status === "Confirmed") ? "Confirmed" : rs.some(r => r.status === "Unclear") ? "Unclear" : "Missing"; const w = weights[d.key] ?? d.weight; return { label: d.label, w, st, pts: w * (st === "Confirmed" ? 1 : st === "Unclear" ? 0.5 : 0) }; });
  const tot = rows.reduce((n, r) => n + r.w, 0), got = rows.reduce((n, r) => n + r.pts, 0);
  return (<div className="pane">
    <h2 className="sec">Scope history</h2>
    <p className="hint">What each client message changed, in order. The latest message wins when the client changes their mind, and every change keeps its quote.</p>
    <ol className="hist">{vs.map((v, i) => <li key={i}>
      <div className="hhead"><b>{v.step.label}</b><span className="hscore">{v.score}%</span></div>
      <p className="hmsg serif">{v.step.text.length > 220 ? v.step.text.slice(0, 220) + "…" : v.step.text}</p>
      {v.events.length ? <ul>{v.events.map((e, j) => <li key={j}><span className={"pill " + EV[e.kind][1]}>{EV[e.kind][0]}</span> {e.label}{e.before ? <em> (was: {e.before})</em> : null}</li>)}</ul> : <p className="hint">No change to the scope.</p>}
    </li>)}</ol>
    <h2 className="sec">How the score is worked out</h2>
    <p className="hint">Rules, not AI: the same messages always give the same score. Each decision this project type needs has a weight. Confirmed counts in full, Unclear counts half, Missing counts zero. You can change the weights on the Score page.</p>
    <table className="formula"><thead><tr><th>Decision</th><th>Status</th><th>Weight</th><th>Points</th></tr></thead><tbody>
      {rows.map(r => <tr key={r.label}><td>{r.label}</td><td><span className={"pill " + (r.st === "Confirmed" ? "teal" : r.st === "Unclear" ? "amber" : "rose")}>{r.st}</span></td><td>{r.w}</td><td>{r.pts}</td></tr>)}
      <tr className="tot"><td colSpan={2}>Score = {got} ÷ {tot}</td><td colSpan={2}>{tot ? Math.round((got / tot) * 100) : 0}%</td></tr>
    </tbody></table>
  </div>);
}
