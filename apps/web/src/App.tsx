import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { analyze, fromOwnPay, pointQuestions, questionsFor, readiness, TYPES, weightItems, type Context, type Score } from "./analyze";
import { turnedDown } from "./refused";
import { setApart } from "./apart";
import { API_URL, analyzeRemote, checkMeaning, type Verdict } from "./api";
import { afterCheck, claimKey, toCheck } from "./meaning";
import AskPanel, { LinkAnswers } from "./asks/AskPanel";
import { createAsk, EXTRA, readAsk, type AskLink, type AskState } from "./asks/links";
import { aiBeside, askedFrom, ownLines, replyFrom } from "./asks/reply";
import { guessLang, known, say, type Lang } from "./lang";
import { checkEvidence } from "./evidence";
import { covers } from "./change";
import { fit, isConflict, SEP, STATUS_WORD } from "./details";
import { applyCorrections, carryOver, corrections, diffReqs, mergeAi, steady, type StatusChange } from "./merge";
import { parseChat, isChat, clientText, guessMe, type ChatMsg, type Span } from "./chat";
import { LIMIT, DEVICE, DRAFTS, saveDraft, contentOf, listProjects, saveProject, replaceProjects, deleteProject, newId, getSettings, setSettings, exportProjects, importProjects, setScope, pendingIds, reconcile, rememberPerson, rescue, type Project, type Signed } from "./store";
import { named, purger, secrets } from "./privacy";
import Paper from "./approval/Paper";
import { contextOf } from "./when";
import Checks from "./Checks";
import { DEMO, DEMO_ME, isWork, openWorkspace } from "./workspace";
import { EXAMPLE_EXTRA, exampleProject, isExample } from "./demo";
import { bossOf, FINAL } from "./people";
import { risksOf, standing } from "./risk";
import { readMoney } from "./deal/talk";
import { bringBack, copyOf, flushSaves, onConflict, onKept, onSync, queueSave, removeProject, retrySaves, sendNow, type SyncState } from "./sync";
import { cloudCopy, cloudGone, cloudList, cloudSave, keepsData, refreshMe, seen as sawList, onSession, signedIn, signOut, type Session } from "./cloud";
import Tabs from "./Tabs";
import Auth from "./Auth";
import Projects, { type Place } from "./Projects";
import { keepScroll, returned, returning, stepBack, toMessageBox, visit } from "./nav";
import Account from "./Account";
import Rail from "./Rail";
import { still } from "./motion";
import { Reading, Ready, StepBar } from "./Steps";
import { copyText, useCopied } from "./copy";
import { savedTheme, switchTheme, useTheme } from "./theme";
import Stairs from "./visuals/Stairs";
import Life from "./visuals/Life";
import Threads from "./visuals/Threads";
import Tour from "./tour/Tour";
import { STOPS } from "./tour/stops";
import LinkPanel, { OldLinks } from "./approval/LinkPanel";
import { pointText, split } from "./approval/parts";
import { closeLink, onClosed, retryClosing, type Closed, type Closing, type Kind } from "./closing";
import { amountsOf, moneyStop, withRecords } from "./deal/plan";
import { clearBoxes, unread, useBoxes } from "./deal/typing";
import { agreementOf, rebuilt, withLang, type Agreement } from "./approval/agreement";
import { createLink, failed, linkUrl, readLink, when, type Answer, type ApprovalLink } from "./approval/links";
import { appHash, parseRoute, projectHash, useTyping, type Route } from "./route";
import ReadView from "./Read";
import AskView from "./Ask";
import Approve from "./Approve";
import Extra from "./Extra";
import { active as inForce, addVersion, bookOf, longDate, newBook, say2, scopeOf, termsOf, withOldApproval, type Book, type Deal, type Method, type Order, type Version, iso } from "./deal/book";
import { delayOf, lostIn, waitsBack } from "./deal/waits";
import { handPayload, takeHandin, type HandItem } from "./deal/handin";
import { afterChange, offerStop, placed, propose, settle, type Draft } from "./deal/orders";
import type { Finding } from "./deal/work";
import { linesOf as chatLines } from "./deal/talk";
import TermsEdit from "./deal/TermsEdit";
import { Deliver, Finish, lifeOf, LogList, Payments, Versions, Waits } from "./deal/After";
import { useAnswers } from "./approval/watch";
import { askFor } from "./questions";
import VoiceTools from "./VoiceTools";
import { nameIn, projectName, looksLikeSentence } from "./names";
import { noProject } from "./tidy";
import { scopeHistory, type Step } from "./history";
import { signoffText, buildBrief, checklistFrom, questionsText, reminders } from "./brief";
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
interface Snapshot { label: string; reqs: Requirement[]; replies: string[]; removed: string[]; signed?: Signed; baseline: Requirement[] | null; scoreFrom: number | null; book: Book }
const stamp = () => when(null);
/** What a client agreed to one by one, for the project record. It stays there when a newer link takes the place of this one. */
function partLog(by: string | undefined, a: Agreement | null | undefined, parts: string[], note1?: string): string {
  const s = a ? split(a, parts) : undefined;
  return `${by} agreed to a part of the agreement.${s ? ` Agreed: ${s.yes.map(pointText).join("; ")}. Still open: ${s.no.map(pointText).join("; ") || "nothing"}.` : ""}${note1 ? ` Note: “${note1}”` : ""}`;
}
/** A deleted project takes its open links with it, so nobody can still read or answer them. */
function endLinks(p: Project) {
  const stop = (kind: Kind, x?: { token?: string; key?: string }) => { if (x?.token && x.key) void closeLink({ kind, token: x.token, key: x.key, pid: p.id, asked: false }); };
  if (p.approval?.status === "pending") stop("approvals", p.approval); if (p.ask?.status === "pending") stop("asks", p.ask);
  for (const o of p.book?.orders ?? []) if (o.state === "sent") stop("approvals", o); for (const h of p.book?.handins ?? []) if (h.state === "sent") stop("approvals", h);
}
/** The book as it was before an action. Payments, deliveries and links that changed since are facts, so Undo leaves them alone. */
function backTo(now: Book, was: Book, label: string, shut: Set<string>): Book {
  const orders = [...was.orders.map(o => (o.state === "sent" && o.token && shut.has(o.token) ? { ...o, state: "draft" as const, token: undefined, key: undefined } : o)), ...now.orders.filter(o => o.state !== "approved" && !was.orders.some(x => x.id === o.id))];
  const b: Book = { ...was, deal: { ...was.deal, pays: withRecords(was.deal.pays, now.deal.pays, amountsOf(now.deal)) }, orders, marks: now.marks, waits: waitsBack(now.waits, was.waits), cash: now.cash, handins: now.handins, rounds: now.rounds, life: now.life, log: now.log };
  return now.versions.length === was.versions.length ? b : say2(b, `Taken back: ${label.toLowerCase()}.`, "you");
}
/** The findings as the user last saw them. Older projects only stored them once approved. */
export const savedReqs = (p: Project) => p.reqs ?? (p.signed?.reqs?.length ? p.signed.reqs : undefined);
/** Which small tabs belong to which step. */
const PART_OF: Record<string, "read" | "ask" | "approve" | "extra"> = { 1: "read", 2: "ask", 3: "approve", 4: "extra" };
const PARTS = { read: "open" as "open" | "agreed" | "message" | "map", ask: "pick" as "pick" | "own" | "send" | "reply", approve: "card" as "card" | "send" | "brief" | "list", extra: "new" as "new" | "story" | "history" };
const tabOf = (step: string): Tab => (step === "score" ? "limits" : STEPS[+step - 1].tabs[0][0]);
const stepOf = (t: Tab) => STEPS.findIndex(s => s.tabs.some(x => x[0] === t));

/** The print window of the browser, where the page can also be saved as a PDF. The page title becomes the file name. */
function printPage(name: string) {
  const was = document.title; document.title = name.replace(/[\\/:*?"<>|·]+/g, "-").replace(/\s*-\s*/g, " - ").trim() || was;
  window.addEventListener("afterprint", () => { document.title = was; }, { once: true }); setTimeout(() => window.print(), 150);
}
function download(name: string, body: string, mime: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: mime })); a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
function copy(t: string, note: (s: string) => void) {
  void copyText(t).then(ok => note(ok ? "Copied" : "Copy failed. Select the text and copy it manually."));
}

/** Home is the start page, or the client list when signed in. "clients" is that list for someone without an account. */
type View = "home" | "about" | "clients" | "money" | "demo" | "demo-money";
const viewOf = (hash: string): View => (["about", "clients", "money", "demo", "demo-money"].includes(hash.slice(1)) ? (hash.slice(1) as View) : "home");

const STILL_OPEN = "The old link could not be cancelled, because the server did not answer. The client can still open it and answer it. BriefReady will keep trying. Continue anyway?";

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
  const [ownName, setYourName] = useState(() => getSettings().yourName);
  const [projects, setProjects] = useState<Project[]>([]);
  const [session, setSession] = useState<Session | null>(signedIn);
  const [authFor, setAuthFor] = useState<string | null>(() => (location.hash === "#signin" ? "" : null));
  const [demoPs, setDemoPs] = useState<Project[]>(() => (/^#(?:demo|p\/demows-)/.test(location.hash) ? openWorkspace() : []));
  const [view, setView] = useState<View>(() => viewOf(location.hash));
  /** The project named in the address when the page loaded. Opened once the account, if any, is ready. */
  const [wanted, setWanted] = useState<Route | null>(() => parseRoute(location.hash));
  /** The small tab open inside each step. */
  const [parts, setParts] = useState(PARTS);
  const setPart = (p: Partial<typeof PARTS>) => setParts(x => ({ ...x, ...p }));
  const [asked, setAsked] = useState<Finding[]>([]); // what the message in step 4 asks for
  const [approval, setApproval] = useState<ApprovalLink | undefined>();
  /** Price, payments, versions and changes of the open project. */
  const [book, setBook] = useState<Book>(newBook);
  /** The latest link with questions, and the language the client reads. */
  const [ask, setAsk] = useState<AskLink | undefined>();
  const [langPick, setLangPick] = useState<Lang | undefined>();
  /** Projects in the list whose client has answered since they were last open. */
  const [answered, setAnswered] = useState<Set<string>>(new Set());
  const [tour, setTour] = useState<number | null>(null), [tourPlay, setTourPlay] = useState(false);
  /** What the person had typed before the tour used the message box. */
  const beforeTour = useRef(""), typing = useRef(0);
  const [load, setLoad] = useState<"loading" | "ready" | "error">("loading");
  /** Projects made on this device while signed out. They are added to an account only when the user asks. */
  const [device, setDevice] = useState<Project[]>(() => listProjects(DEVICE));
  const [sync, setSync] = useState<SyncState>("saved");
  /** The server loses its data when it restarts, so people are told to keep a backup. */
  const [temporary, setTemporary] = useState(false);
  const [original, setOriginal] = useState("");
  const [replies, setReplies] = useState<string[]>([]);
  const [reqs, setReqs] = useState<Requirement[]>([]);
  const [type, setType] = useState("website");
  const [tab, setTab] = useState<Tab>("review");
  const [paper, setPaper] = useState<"card" | "brief" | Version>("card");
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
  const [theme, setTheme] = useState<"light" | "dark">(savedTheme);
  const [typeOv, setTypeOv] = useState<string | undefined>();
  const [msgEdit, setMsgEdit] = useState<string | null>(null);
  const [injection, setInjection] = useState(false);
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [aiNote, setAiNote] = useState("");
  const [busy, setBusy] = useState(false);
  /** How many points the meaning check moved to "ask the client". Null until it has run. */
  const [checked, setChecked] = useState<number | null>(null);
  const [scoreFrom, setScoreFrom] = useState<number | null>(null);
  /** Where the open project is kept. Demos and projects started while signed out never enter an account silently. */
  const [home, setHome] = useState<"account" | "device" | "none" | "demo">("device");
  /** The demo chats are written by a freelancer called Ali, so the client pages say so too. */
  const [demoName, setDemoName] = useState(DEMO_ME), yourName = home === "demo" ? demoName : ownName;
  /** A name typed in the demo stays in the demo. It never reaches the user's own projects, and theirs is never shown there. */
  const nameMe = (n: string) => { if (home === "demo") return setDemoName(n); setYourName(n); setSettings({ yourName: n }); };
  const pidRef = useRef("");
  /** What the open chat export knows besides its words: when each message was sent, and unclear short answers. */
  const ctxRef = useRef<Context>({});
  const tourPid = useRef(""); // the tour's project, thrown away on leaving it
  const seen = useRef(new Map<string, Verdict>()); // meaning checks already made for this project
  const checking = useRef<"" | "busy" | "done" | "failed">("");
  const [checkingNow, setCheckingNow] = useState(false), [checkAgain, setCheckAgain] = useState(0);
  const checkTries = useRef(0), checkHold = useRef(0), [unchecked, setUnchecked] = useState(0);
  const goneRef = useRef<string[]>([]); // current "removed" list, for answers that arrive later
  const undoRef = useRef<() => void>(() => undefined);
  const shut = useRef(new Set<string>()); // links the server has confirmed as closed
  const uid = useRef("");            // account whose projects are loaded
  const saveOnSignIn = useRef(false); // the user signed in to keep the open project
  const runId = useRef(0);           // only the newest AI request may change the findings
  const savedAs = useRef<string | null>(null); // content already stored; null right after opening
  /** What is on the screen now, also before the first change. */
  const shownAs = useRef("");
  useTheme(theme);

  const full = original + replies.map(r => SEP + r).join("");
  const started = original !== "";
  const kindName = TYPES.find(t => t[0] === type)?.[1] ?? type;
  const clientWho = chat?.msgs.find(m => m.sender !== chat.me)?.sender?.replace(/\s+(client|customer)$/i, "") ?? (chat ? undefined : nameIn(original)) ?? "the client";
  /** The language to talk to the client in: what the user chose, else the script the client writes in. */
  const lang: Lang = langPick ?? (approval?.status === "pending" ? approval.lang : undefined) ?? (ask?.status === "pending" ? ask.lang : undefined) ?? guessLang(full);
  const [asJob, setAsJob] = useState("");
  /** Nothing in this message is about work, so eight project questions would be silly. The user can still go on with it. */
  const noJob = started && !busy && !signed && replies.length === 0 && asJob !== pid && noProject(original, reqs);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>();
  const note = (text: string, undo = false) => { clearTimeout(toastTimer.current); setToast({ text, undo }); toastTimer.current = setTimeout(() => setToast(null), undo ? 7000 : 3500); };

  /** Remembers the state before an action so it can be undone. */
  const remember = (label: string) => setUndos(u => [...u, { label, reqs, replies, removed, signed, baseline, scoreFrom, book }].slice(-30));
  function undo() {
    const last = undos[undos.length - 1]; if (!last) return;
    stopAi();
    setReqs(last.reqs); setReplies(last.replies); setRemoved(last.removed); setSigned(last.signed); setBaseline(last.baseline); setScoreFrom(last.scoreFrom); clearBoxes(); setBook(b => backTo(b, last.book, last.label, shut.current));
    setUndos(u => u.slice(0, -1)); note("Undone: " + last.label.toLowerCase());
  }
  /** Ignores an AI answer that is still on its way, so it cannot overwrite something newer. */
  const stopAi = () => { runId.current++; setBusy(false); };
  /** A change the user makes to the findings themselves. */
  const editReqs = (label: string, f: (rs: Requirement[]) => Requirement[], gone?: string) => { remember(label); setReqs(f); if (gone) setRemoved(r => [...r, gone]); note(label, true); };

  /** Loads the account's projects and merges anything this device has not sent yet. */
  async function loadCloud(id: string) {
    setLoad("loading"); setProjects([]);
    const [all, gone] = await Promise.all([cloudList(), cloudGone()]), list = gone && all;
    if (uid.current !== id) return;
    void refreshMe();
    // After the free server was cleared, the same person gets a new account. Their projects are still in this browser.
    const before = session ? rememberPerson(session.user.email, id) : signedIn() ? rememberPerson(signedIn()!.user.email, id) : [];
    if (list?.length === 0 && before.length) { const back = rescue(id, before); if (back.length) note(`${back.length} project${back.length === 1 ? "" : "s"} brought back from this browser`); }
    if (list) sawList(list, pendingIds(id));
    const local = listProjects(id);
    if (list === null) { setProjects(local); setLoad("error"); return; }
    const m = reconcile(list, local, pendingIds(id), gone ?? []);
    replaceProjects(m.list, id); setProjects(m.list); setLoad("ready");
    m.push.forEach(queueSave);
  }
  useEffect(() => {
    onSync(setSync);
    onConflict(c => { setProjects(ps => [c, ...ps]); note("This project was also changed on another device. That version is kept as a copy in your client list."); });
    onKept(p => note(`“${p.name}” was deleted on another device, but you changed it here, so it was kept.`));
    void keepsData().then(k => setTemporary(k === false));
    const enter = (s: Session) => {
      setSession(s);
      if (uid.current === s.user.id) return;
      uid.current = s.user.id; setScope(s.user.id); setAuthFor(null); setView(v => (v === "money" || v.startsWith("demo") ? v : "home")); // a refresh stays on the page
      if (saveOnSignIn.current) { saveOnSignIn.current = false; savedAs.current = ""; setHome("account"); deleteProject(pidRef.current, DRAFTS); deleteProject(pidRef.current, DEVICE); }
      setDevice(listProjects(DEVICE));
      setTimeout(() => void loadCloud(s.user.id), 0);
    };
    const stop = onSession(s => {
      if (s) return enter(s);
      const left = uid.current ? pendingIds(uid.current).length : 0;
      uid.current = ""; setSession(null); setScope(DEVICE); setProjects([]); setLoad("loading"); setView("home"); reset(); note(left ? `Signed out. ${left} project${left === 1 ? " has" : "s have"} changes that did not reach your account yet. They are kept in this browser and sent when you sign in again.` : "Signed out");
    });
    // What did not reach the account is sent again by itself when the connection is back, and now and then.
    const resend = () => { if (uid.current && !document.hidden && pendingIds().length) void retrySaves(pendingIds()); };
    const every = setInterval(resend, 30000); window.addEventListener("online", resend);
    const leave = () => { void flushSaves(); };
    window.addEventListener("pagehide", leave);
    return () => { stop(); clearInterval(every); window.removeEventListener("online", resend); window.removeEventListener("pagehide", leave); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // The same browser can have the app open twice. The other tab writes, and this one follows, so an old screen never overwrites newer work.
  const follow = useRef<(e: StorageEvent) => void>(() => undefined);
  follow.current = e => {
    if (!e.key?.startsWith("briefready.projects.v1") || e.key.endsWith(".pending")) return;
    if (session) setProjects(listProjects()); setDevice(listProjects(DEVICE));
    if (!started || !pid || home === "none" || home === "demo") return;
    const q = listProjects(home === "device" ? DEVICE : undefined).find(x => x.id === pid);
    if (!q) { goHome(); return note("This project was deleted or moved in another tab."); }
    if (contentOf(q) === savedAs.current || contentOf(q) === shownAs.current) return;
    const at = window.scrollY; openProject(pid, stepNow === undefined ? "1" : String(stepNow + 1)); setTimeout(() => window.scrollTo(0, at), 0); note("Updated with what you changed in your other tab");
  };
  useEffect(() => { const f = (e: StorageEvent) => follow.current(e); window.addEventListener("storage", f); return () => window.removeEventListener("storage", f); }, []);
  const leaveAccount = async () => { await flushSaves(); await signOut(); };
  async function addDevice(ids: string[]) {
    let n = 0; const who = uid.current;
    for (const p of listProjects(DEVICE).filter(x => ids.includes(x.id))) if (uid.current === who && (await cloudSave(p)) && uid.current === who) { saveProject(p); deleteProject(p.id, DEVICE); n++; }
    setProjects(listProjects()); setDevice(listProjects(DEVICE));
    note(n === ids.length ? `${n} project${n === 1 ? "" : "s"} added to your account` : `${n} of ${ids.length} added. The rest are still on this device.`);
  }
  /** Deletes a project that is only in this browser, and stops the links its client may still have. */
  function removeHere(id: string) {
    const p = listProjects(DEVICE).find(x => x.id === id); if (!p || !confirm(`Delete “${p.name}”? This cannot be undone. Links the client has not answered stop working. What they already approved stays open for them.`)) return;
    if (id === pid) goHome();
    endLinks(p); deleteProject(id, DEVICE); setDevice(listProjects(DEVICE)); note("Project deleted");
  }
  /** Deletes a project from the account. Edits that never arrived there are sent first, so the copy under Backups has them. */
  async function removeAccount(p: Project) {
    if (!confirm(`Delete “${p.name}”? You can bring it back for 30 days under Backups. Links the client has not answered stop working. What they already approved stays open for them.`)) return;
    const who = uid.current; if (id0() === p.id) goHome();
    const sent1 = await sendNow(p.id); if (uid.current !== who) return;
    if (!sent1 && !confirm("The newest changes in this project could not be sent to your account, so they will not be under Backups. Delete it anyway?")) return note("The project was kept.");
    if (!(await removeProject(p.id))) return note("Could not delete it. Check your connection and try again.");
    endLinks(p); deleteProject(p.id); setProjects(ps => ps.filter(x => x.id !== p.id)); note("Project deleted. It is under Backups for 30 days.");
  }
  const id0 = () => pidRef.current;
  /** The demo has no Backups. It can be put back as it was at the start. */
  function removeDemo(p: Project) { if (!confirm(`Delete “${p.name}” from the demo? “Start the demo again” brings it back.`)) return; if (pidRef.current === p.id) goHome("demo"); deleteProject(p.id, DEMO); setDemoPs(listProjects(DEMO)); note("Deleted from the demo"); }
  /** Brings back a deleted project, or puts an older version next to the one that is there. */
  async function restoreCopy(id: string, day: string): Promise<boolean> {
    const who = uid.current, r = await cloudCopy(id); if (uid.current !== who) return false;
    if (!r.ok) { note(r.error); return false; }
    const now = listProjects().find(p => p.id === r.data.id), p = { ...(now ? copyOf(r.data, now, "version of " + day) : r.data), updated: Date.now() };
    if (!listProjects().some(x => x.id === p.id) && listProjects().length >= LIMIT) { note(`Your list already has ${LIMIT} projects. Delete one first, then restore this.`); return false; }
    if (!saveProject(p)) { note("This browser has no space left, so nothing was restored."); return false; }
    bringBack(p); setProjects(listProjects()); note(now ? "The older version is now a project of its own. Finances keeps counting the current one." : "Project restored. Send new links if the client still has to answer."); return true;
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
    const a = analyze(combine(text, rs), offsetOf(text, rs), ty, ctxRef.current);
    for (const r of prev) if (r.doubt && r.status === "Unclear" && r.manual === undefined) seen.current.set(claimKey(r), { id: r.id, says: "partly", reason: r.why });
    const next = afterCheck(carryOver(prev, a.reqs, gone), seen.current);
    setInjection(a.injection); setOriginal(text); setReplies(rs); setReqs(next); setType(a.projectType);
    if (ai) askAi(text, rs, ty, a.reqs, a.projectType, a.injection, text === original && rs.length > replies.length && replies.every((r, i) => r === rs[i]) ? { reqs: prev, length: combine(text, replies).length } : undefined); else { stopAi(); setAiNote(""); }
    return { reqs: next, projectType: a.projectType };
  }
  function askAi(text: string, rs: string[], ty: string | undefined, rules: Requirement[], projectType: string, injected: boolean, before?: { reqs: Requirement[]; length: number }) {
    if (!API_URL || home === "demo") return; // the demo is read with the built-in rules only
    const id = ++runId.current; setBusy(true); setChecked(null); setUnchecked(0); checkTries.current = 0; checkHold.current = 0;
    analyzeRemote(combine(text, rs), offsetOf(text, rs), ty).then(res => {
      if (id !== runId.current) return;
      setBusy(false);
      if (res && "reqs" in res) {
        const keys = new Set(weightItems(projectType).map(d => d.key));
        const t = combine(text, rs), merged = mergeAi(rules, aiBeside(res.reqs, t).filter(r => !fromOwnPay(r, t)).map(r => turnedDown(r, t)), keys), next = before ? steady(before.reqs, merged, before.length, t) : merged;
        setReqs(cur => afterCheck(carryOver(cur, next, goneRef.current, false), seen.current));
        setInjection(res.injection || injected); setAiNote("ok:" + res.provider);
      } else { setAiNote("off:" + (res?.error ?? "")); console.warn("[BriefReady] AI unavailable:", res?.error); }
    });
  }
  function recheck() {
    const a = analyze(full, offsetOf(original, replies), typeOv, ctxRef.current);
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
      setChat({ msgs, spans: ct.spans, me: who }); ctxRef.current = contextOf(msgs, ct.spans, ct.doubts);
      if (ct.dropped) note(`Chat is long: using the latest ${ct.count} client messages. Pick a start date to choose others.`);
      t = ct.text;
    } else { setChat(null); ctxRef.current = {}; }
    return t;
  }
  /** Clears everything that belongs to the project on screen. */
  function clearWork() { stopAi(); clearBoxes(); setDone(new Set()); setQEdits({}); setQGone(new Set()); setExtraQs([]); setBaseline(null); setRemoved([]); setUndos([]); setScoreFrom(null); setMsgEdit(null); setSignEdit(null); setApproval(undefined); setBook(newBook()); setAsk(undefined); setLangPick(undefined); seen.current.clear(); checking.current = ""; setCheckingNow(false); setAsked([]); setAiNote(""); setTab("review"); setParts(PARTS); setActive(null); }
  function openProject(id: string, step: string = "1"): boolean {
    // This device's copy is always the newest one, because every edit is written here first.
    const mine = session ? listProjects().find(x => x.id === id) ?? projects.find(x => x.id === id) : undefined;
    const here = mine ? undefined : listProjects(DEVICE).find(x => x.id === id);
    const p = isWork(id) ? listProjects(DEMO).find(x => x.id === id) : mine ?? here ?? listProjects(DRAFTS).find(x => x.id === id);
    if (!p) { note(session ? "That project was not found." : "That project is not in this browser. If it is in an account, sign in to open it."); return false; }
    const t = prepare(p.raw, p.me, p.exclude, p.from); if (t === null) return false;
    clearWork(); setTab(tabOf(step));
    setDraft(p.raw); setRaw(p.raw); setMe(p.me); setExclude(p.exclude); setFrom(p.from); setWeights(p.weights); setSigned(p.signed);
    setPid(p.id); setPname(p.name); setTypeOv(p.typeOv); setRemoved(p.removed ?? []); setDone(new Set(p.done ?? []));
    setApproval(p.approval); setBook(withOldApproval(bookOf(p.book), p.signed)); setAsk(p.ask); setLangPick(p.lang);
    if (p.asks) { setExtraQs(p.asks.extra); setQGone(new Set(p.asks.gone)); setQEdits(p.asks.edits); setMsgEdit(p.asks.msg); }
    // Opening only shows what was saved. Nothing is re-read or written until the user changes something.
    savedAs.current = null; setHome(isWork(id) ? "demo" : mine ? "account" : here ? "device" : "none");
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
      const a = run(t, [], undefined, [], [], ai && !noProject(t, analyze(t).reqs)); // a message about lunch does not use up the AI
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
  function reset() { clearWork(); setHome("none"); setChat(null); setMe(""); setExclude([]); setFrom(""); setPid(""); setSigned(undefined); setOriginal(""); setReplies([]); setReqs([]); setDraft(""); }
  /** Back to the project list. Saves that are still waiting carry on in the background. */
  function goHome(to: View = home === "demo" && started ? "demo" : "home", keepMessage = false) { if (to.startsWith("demo")) setDemoPs(openWorkspace()); if (tourPid.current) { deleteProject(tourPid.current, DRAFTS); tourPid.current = ""; } if (isExample(pid)) deleteProject(pid, DRAFTS); reset(); if (!keepMessage) setToast(null); if (session) setProjects(listProjects()); setDevice(listProjects(DEVICE)); setView(to); window.scrollTo(0, 0); }
  function myProjects() { goHome(session ? "home" : "clients"); }

  // The address follows the screen, and the screen follows the address when the user goes Back or Forward.
  const here = started ? projectHash(pid, tab === "limits" ? "score" : String(stepOf(tab) + 1), tab === "limits" ? undefined : parts[PART_OF[String(stepOf(tab) + 1)]]) : view === "home" ? "" : "#" + view;
  const showPart = (r: Route) => { const k = PART_OF[r.step]; if (k) setPart({ [k]: r.part ?? PARTS[k] } as Partial<typeof PARTS>); };
  const goTo = (hash: string) => {
    if (hash === "#signin") { if (!session) setAuthFor(""); return; }
    const r = parseRoute(hash);
    if (!r) { const v = viewOf(hash), to = v; if (started || view !== to) goHome(to); }
    else if (started && r.id === pid) { setTab(tabOf(r.step)); showPart(r); }
    else if (openProject(r.id, r.step)) showPart(r);
    else { history.replaceState(history.state, "", location.pathname + location.search); goHome("home", true); }
  };
  /** One yes, however it reached us: a new version, and the project shows exactly what was agreed. */
  function approve(id: string, v: { at: string; /** When the server saved the answer, so two devices write down the same thing. */ ts?: number; how: Method; by?: string; note?: string; reqs: Requirement[]; deal: Deal; agreement: Agreement }) {
    const n = (inForce(book)?.n ?? 0) + 1;
    stopAi();
    setBook(b => say2(addVersion(b, { id, at: v.at, ts: v.ts ?? Date.now(), by: v.by, method: v.how, note: v.note, reqs: v.reqs, deal: v.deal, agreement: { ...v.agreement, n }, what: n === 1 ? "First approved scope" : "New agreement approved" }), `Version ${n} approved.`, "client", v.how, v.ts));
    setSigned({ at: v.at, reqs: v.reqs, by: v.by, how: v.how, deal: v.deal, agreement: { ...v.agreement, n }, n });
  }
  // Watches for the client's answer while the project is open. What gets approved is what the client was shown.
  const sent = book.orders.filter(o => o.state === "sent" && o.token);
  const handed = book.handins.filter(h => h.state === "sent");
  const waitingFor = started ? [...(approval?.status === "pending" && !signed ? [approval] : []), ...sent.map(o => ({ token: o.token!, key: o.key })), ...handed] : [];
  useAnswers(waitingFor, (token, r) => {
    if (!r) {
      if (approval?.token === token) { setApproval({ ...approval, status: "withdrawn", gone: true }); note("The server no longer knows your approval link. Make a new one."); }
      const o = sent.find(x => x.token === token); if (o) { putOrder({ ...o, state: "draft", token: undefined, key: undefined }); note(`The server no longer knows the link for “${o.title}”. Make a new one.`); }
      if (handed.some(h => h.token === token)) { stopHandin(token); note("The server no longer knows the link for the finished work. Make a new one."); }
      return;
    }
    const ts = r.answered_at ? +new Date(r.answered_at) : undefined, at = when(r.answered_at), by = r.name ?? undefined, note1 = r.note || undefined;
    if (approval?.token === token) {
      setApproval({ ...approval, status: r.status, name: by, note: note1, parts: r.parts ?? undefined });
      if (r.status === "yes") {
        if (approval.base !== undefined && approval.base !== (inForce(book)?.id ?? null)) { setUndos([]); setBook(b => say2(b, `${by} said yes to an older agreement. Nothing was changed.`, "client", "link", ts)); return note(`${by} said yes to an older version. Send the latest one.`); }
        setUndos([]); // a client's answer cannot be undone
        approve("a-" + token, { at, ts, by, how: "link", reqs: approval.reqs, deal: approval.deal ?? book.deal, agreement: approval.shown ?? r.payload ?? rebuilt(approval.reqs, yourName, clientWho, pname) });
        note(`${by} said yes. The scope is locked.`);
      } else if (r.status === "change" || r.status === "partial") { setBook(b => say2(b, r.status === "change" ? `${by} asked for a change: ${note1}` : partLog(by, approval.shown ?? r.payload, r.parts ?? [], note1), "client", "link", ts)); note(r.status === "change" ? `${by} asked for a change. See step 3, Approve.` : `${by} agreed to a part of it. See step 3, Approve.`); }
      return;
    }
    // Finished work is a matter of its own. This answer never touches the agreement, the price or the payments.
    if (handed.some(h => h.token === token)) {
      if (r.status === "withdrawn") return stopHandin(token);
      const got = takeHandin(book, token, { status: r.status, by: by ?? clientWho, note: note1, parts: r.parts ?? undefined, ts: ts ?? Date.now() }, checklist); if (!got) return;
      setUndos([]); setBook(b => takeHandin(b, token, { status: r.status, by: by ?? clientWho, note: note1, parts: r.parts ?? undefined, ts: ts ?? Date.now() }, checklist)?.book ?? b);
      setDone(s => { const n = new Set(s); for (const [id, m] of Object.entries(got.marks)) if (m.state === "accepted") n.add(id); else n.delete(id); return n; });
      return note((r.status === "yes" ? `${by} accepted the finished work.` : r.status === "partial" ? `${by} accepted a part of the work. See the checklist.` : `${by} sent the work back. See the checklist.`) + (got.skipped.length ? " Some parts were reworded since, so they stay as they are." : ""));
    }
    const o = sent.find(x => x.token === token);
    if (o && (r.status === "yes" || r.status === "no" || r.status === "change" || r.status === "partial")) { setUndos([]); answered1(o, { status: r.status, by, note: note1, at, ts, how: "link" }); }
    // Closed from another device, or because another offer for the same version got its yes.
    else if (o && r.status === "withdrawn") { shut.current.add(token); putOrder({ ...o, state: o.base === inForce(book)?.id ? "withdrawn" : "old" }); }
  });
  /** The client's answer to a priced change. */
  function answered1(o: Order, a: { status: "yes" | "no" | "change" | "partial"; by?: string; note?: string; at: string; ts?: number; how: Method }, from: Book = book) {
    const s = settle(from, o.id, a), who = a.by ?? clientWho;
    if (s.result === "same") return;
    if (s.now) {
      const { reqs: next, deal, agreement } = s.now, own = placed(full, next, o), n = inForce(s.book)!.n;
      // Other offers were made for the version before this one, so their links stop here.
      const rest = s.book.orders.filter(x => x.id !== o.id && x.state === "sent" && x.token); rest.forEach(x => void stopLink("approvals", x.token!, x.key!, false));
      stopAi(); setBaseline(reqs); if (o.msg.trim()) setReplies([...replies, o.msg.trim()]); setReqs(own);
      setBook({ ...s.book, orders: s.book.orders.map(x => (rest.includes(x) ? { ...x, state: "old" } : x)) });
      setSigned({ at: a.at, reqs: own.map(x => ({ ...x })), by: a.by, how: a.how, deal, agreement: { ...agreement, n }, n });
    } else setBook(s.book);
    note({ active: `${who} agreed. The agreement is updated.`, declined: `${who} kept the original plan.`, asked: `${who} wants something different. See step 4.`, old: `${who} said yes to an older offer. Nothing was changed.`, same: "" }[s.result]);
  }
  /** Passwords, card and account numbers in the client's words. */
  const found = useMemo(() => secrets(full).filter(s => s.hard), [full]);
  /** Dots of the same length take their place, in everything this project keeps. Undo would bring them back, so its list is cleared. */
  function hidePrivate() {
    const typing = "briefready.typing.extra." + pid; let typed = ""; try { typed = sessionStorage.getItem(typing) ?? ""; } catch { /* nothing kept */ }
    stopAi(); const p = purger(full, [raw, original, replies, reqs, chat, signed, book, approval, ask, extraQs, qEdits, msgEdit, pname, typed]);
    setRaw(p(raw)); setOriginal(p(original)); setReplies(p(replies)); setReqs(p); setUndos([]); setBaseline(null); setRemoved(p); setChat(p); setSigned(p); setBook(p);
    setApproval(p); setAsk(p); setExtraQs(p); setQEdits(p); setMsgEdit(p); setSignEdit(p); setPname(p);
    if (typed) try { sessionStorage.setItem(typing, p(typed)); } catch { /* nothing kept */ }
    note("Hidden in this project. Delete it from your chat app too.");
  }
  /** Asks the server to close a link of this project. Nothing is called cancelled before it answers. */
  const stopLink = (kind: Kind, token: string, key: string, asked: boolean, of = pid) => closeLink({ kind, token, key, pid: of, asked });
  const linkClosed = useRef<(c: Closing, r: Closed) => boolean>(() => false);
  linkClosed.current = (c, r) => {
    if (r === "closed") shut.current.add(c.token);
    if (c.pid !== pid || !started) return false;
    const o = book.orders.find(x => x.token === c.token && x.state === "sent"), hand = book.handins.some(h => h.token === c.token && h.state === "sent"), first = approval?.token === c.token && approval.status === "pending", q = ask?.token === c.token && ask.status === "pending";
    if (r === "closed") {
      if (first) setApproval(a => (a?.token === c.token ? { ...a, status: "withdrawn" } : a));
      if (q) setAsk(a => (a?.token === c.token ? { ...a, status: "withdrawn" } : a));
      if (o) setBook(b => ({ ...b, orders: b.orders.map(x => (x.token === c.token && x.state === "sent" ? { ...x, state: "withdrawn" } : x)) }));
      if (hand) stopHandin(c.token);
      if (c.asked) note("Link cancelled. It no longer opens.");
    } else if (r === "answered") {
      if (first || q || o || hand) note("The client answered just before. Their answer is coming in.");
      // Nobody waits for this link any more, but what the client did is still written down.
      else if (c.kind === "approvals") void readLink(c.token, c.key).then(a => { if (a && !failed(a) && pidRef.current === c.pid) { setUndos([]); setBook(b => say2(b, `${a.name ?? "The client"} answered “${a.status}” to an older link on ${when(a.answered_at)}. Nothing was changed.`, "client", "link")); } });
    }
    return true;
  };
  useEffect(() => { onClosed((c, r) => linkClosed.current(c, r)); }, []);
  // A link that could not be closed is tried again by itself: when a project opens, when the internet is back, and now and then.
  useEffect(() => {
    const again = () => { if (!document.hidden) void retryClosing(pid); };
    again(); const t = setInterval(again, 30000); window.addEventListener("online", again);
    return () => { clearInterval(t); window.removeEventListener("online", again); };
  }, [pid]);
  const boxes = useBoxes();
  /** Why the price and the payments cannot go into an agreement now. */
  const stop = unread("terms", boxes) || moneyStop(book.deal);
  const moneyOk = () => { if (stop) { note(stop); setPart({ approve: "card" }); setTimeout(() => document.querySelector(".terms")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80); } return !stop; };
  const names = () => ({ from: yourName.trim(), who: clientWho, project: pname, kind: kindName });
  const putOrder = (o: Order) => setBook(b => ({ ...b, orders: b.orders.some(x => x.id === o.id) ? b.orders.map(x => (x.id === o.id ? o : x)) : [...b.orders, o] }));
  async function sendOrder(o: Order): Promise<string> {
    const no = offerStop(book, o); if (no) return no;
    const id = pid, a = { ...o.next!.agreement, from: yourName.trim(), lang }, r = await createLink(withLang({ ...a, budget: "" }, lang), o.token && o.state === "sent" ? { token: o.token, key: o.key! } : undefined, `${id}.${o.base}`);
    if (failed(r)) return r.error === "off" ? "Approval links are not switched on for this copy of BriefReady. Save the change and record the answer yourself." : r.error;
    if (pidRef.current !== id) { void stopLink("approvals", r.token, r.key, false, id); return ""; }
    // Kept as it was sent, so the approved version is what the client read.
    putOrder({ ...o, next: { ...o.next!, agreement: a }, token: r.token, key: r.key, state: "sent", sentAt: Date.now() }); note("The link is ready to send");
    return "";
  }
  const stopHandin = (token: string) => setBook(b => ({ ...b, handins: b.handins.map(h => (h.token === token && h.state === "sent" ? { ...h, state: "withdrawn" as const } : h)) }));
  /** A link where the client accepts the finished work, or says what is missing. */
  async function askHandin(items: HandItem[], where: string): Promise<string> {
    if (secrets(where).some(s => s.hard)) return "This looks like a password or a private number. Send it in another way.";
    const id = pid, old = handed[handed.length - 1], r = await createLink(handPayload(items, where, pname, yourName.trim(), lang), old);
    if (failed(r)) return r.error;
    if (pidRef.current !== id) { void stopLink("approvals", r.token, r.key, false, id); return ""; }
    setBook(b => say2({ ...b, handins: [...b.handins.map(h => (h.token === old?.token && h.state === "sent" ? { ...h, state: "withdrawn" as const } : h)), { token: r.token, key: r.key, at: Date.now(), items: items.map(i => ({ id: i.id, text: i.text })), ...(where.trim() ? { where: where.trim() } : {}), state: "sent" as const }] }, `Sent the finished work for checking: ${items.map(i => i.text).join("; ")}.`, "you"));
    note("The link is ready to send"); return "";
  }
  const cancelOrder = (o: Order) => { if (o.token) void stopLink("approvals", o.token, o.key!, true); else putOrder({ ...o, state: "withdrawn" }); };
  const linkText = (o: Order) => say(lang, "Hi{0}, here is the change we talked about for {1}, with the cost and the date. Please check it: {2}", clientWho === "the client" ? "" : " " + clientWho, pname, linkUrl(o.token!));
  /** The client agreed in a chat or on a call. Recorded as the freelancer's own note. */
  async function recordOrder(o: Order, how: Method): Promise<string> {
    const no = offerStop(book, o); if (no) return no;
    const id = pid;
    // The client may have answered the link a moment ago. Then that answer counts, not this note.
    if (o.token && o.state === "sent") {
      const was = await stopLink("approvals", o.token, o.key!, false);
      if (was === "answered") return "The client has just answered the link. Look at that answer first.";
      if (was === "unsure" && pidRef.current === id && !confirm(STILL_OPEN)) return "Nothing was recorded. The old link could not be cancelled yet. BriefReady keeps trying while it is open.";
    }
    if (pidRef.current !== id) return "";
    remember("Recorded the client’s yes");
    answered1(o, { status: "yes", at: stamp(), how }, book.orders.some(x => x.id === o.id) ? book : { ...book, orders: [...book.orders, o] });
    return "";
  }
  /** A later delivery date goes to the client like any other change. */
  async function proposeDate(date: string, why: string) {
    const o = { ...propose(book, [], "", { free: true, working: false, date }, names(), book.assume), title: "New delivery date " + longDate(date), note: why, lost: lostIn(delayOf(book.waits, "", iso(new Date())), iso(new Date())) };
    const err = await sendOrder(o); if (err) { putOrder(o); note(err); }
    setPart({ extra: "new" }); setTab("scope");
  }
  // Watches for the client's answers to the questions. They go into the project as soon as they arrive.
  useEffect(() => {
    if (!started || ask?.status !== "pending") return;
    let gone = false;
    const look = async () => {
      if (document.hidden) return;
      const r = await readAsk(ask.token, ask.key);
      if (gone) return;
      if (r.ok ? r.data.status === "withdrawn" : r.status === 404) { gone = true; setAsk(a => (a?.token === ask.token ? { ...a, status: "withdrawn", gone: !r.ok } : a)); return; }
      if (!r.ok || r.data.status !== "done" || !r.data.answers) return;
      gone = true; takeAnswers.current(r.data);
    };
    void look(); const t = setInterval(look, 4000); document.addEventListener("visibilitychange", look);
    return () => { gone = true; clearInterval(t); document.removeEventListener("visibilitychange", look); };
  }, [started, ask?.token, ask?.status]); // eslint-disable-line react-hooks/exhaustive-deps
  const takeAnswers = useRef<(s: AskState) => void>(() => undefined);
  /** Adds the answers as a client reply. The brief, the score and the agreement are all worked out from that text. */
  function addAnswers(link: AskLink, texts: string[], from: string): void {
    remember("Added the client’s answers"); setScoreFrom(score.value); setBaseline(reqs);
    run(original, [...replies, ...texts], typeOv, reqs, removed);
    setAsk(link); setPart({ ask: "reply" });
    note(`${from} answered your questions`, true);
  }
  takeAnswers.current = s => {
    if (!ask || !s.answers) return;
    const from = s.name ?? "The client", extra = s.answers.find(g => g.id === EXTRA)?.text.replace(/— Client reply —/g, " ").replace(/^Answers through the link from /, "").trim();
    const reply = replyFrom(from, ask.asked, s.answers), done: AskLink = { ...ask, status: "done", name: from, given: s.answers, reply };
    const texts = [reply, ...(extra ? [extra] : [])].filter(Boolean);
    if (texts.length) addAnswers(done, texts, from); else setAsk(done);
  };
  const askGone = ask?.status === "done" && !!ask.reply && !replies.includes(ask.reply);
  const dropAsk = () => { if (ask?.status === "pending") void stopLink("asks", ask.token, ask.key, true); };
  const textOf = (q: Question) => (qEdits[q.id] ?? q.text).trim() || q.text;
  async function makeAsk(): Promise<string> {
    const id = pid, old = ask, asked = askedFrom(qs, textOf, reqs).slice(0, 40);
    if (!asked.length) return "Tick at least one question first.";
    // The old link is closed first. If the client has just answered it, those answers are taken instead of being lost.
    if (old?.status === "pending") {
      const was = await stopLink("asks", old.token, old.key, true);
      if (was === "answered") return "The client has just answered the last link. The answers are coming in.";
      if (was === "unsure") return "The last link could not be closed, so no new one was made. Check your internet and try again.";
      if (pidRef.current !== id) return "";
    }
    const r = await createAsk({ sender: yourName.trim().slice(0, 80), project: pname.trim().slice(0, 120), lang, questions: asked, own: ownLines(asked) });
    if (!r.ok) return r.error;
    if (pidRef.current !== id) { void stopLink("asks", r.data.token, r.data.key, false, id); return ""; }
    setAsk({ ...r.data, at: Date.now(), lang, asked, status: "pending" });
    return "";
  }
  // On the list of clients: which of them have answered while their project was closed.
  useEffect(() => {
    if (started) return;
    const waiting = [...(session ? projects : device)].filter(p => p.ask?.status === "pending" || (p.approval?.status === "pending" && !p.signed) || p.book?.orders?.some(o => o.state === "sent") || p.book?.handins?.some(h => h.state === "sent")).slice(0, 12);
    if (!waiting.length) return;
    let gone = false;
    const look = () => { if (!document.hidden) for (const p of waiting) {
      const hit = () => { if (!gone) setAnswered(s => (s.has(p.id) ? s : new Set(s).add(p.id))); };
      if (p.ask?.status === "pending") void readAsk(p.ask.token).then(r => { if (r.ok && r.data.status === "done") hit(); });
      for (const t of [...(p.approval?.status === "pending" && !p.signed ? [p.approval.token] : []), ...(p.book?.orders ?? []).filter(o => o.state === "sent" && o.token).map(o => o.token!), ...(p.book?.handins ?? []).filter(h => h.state === "sent").map(h => h.token)]) void readLink(t).then(r => { if (r && !failed(r) && r.status !== "pending" && r.status !== "withdrawn") hit(); });
    } };
    look(); const t = setInterval(look, 30000);
    return () => { gone = true; clearInterval(t); };
  }, [started, session, projects, device]);
  const dropLink = () => { if (approval?.status === "pending") void stopLink("approvals", approval.token, approval.key, true); };
  /** Before something else takes its place. False when the client has already answered, so nothing should be replaced now. */
  async function endLink(): Promise<boolean> {
    if (approval?.status !== "pending") return true;
    const id = pid, was = await stopLink("approvals", approval.token, approval.key, false);
    if (pidRef.current !== id) return false;
    if (was === "answered") { note("The client has just answered the link. Look at that answer first."); return false; }
    if (was === "unsure" && !confirm(STILL_OPEN)) { note("Nothing was changed. The old link could not be cancelled yet."); return false; }
    setApproval(a => (a?.token === approval.token ? { ...a, status: "withdrawn" } : a)); return true;
  }
  async function makeLink(): Promise<string> {
    if (stop) return stop;
    if (reqs.some(isConflict) && !confirm("The client gave conflicting answers that are still open. They will see this in the agreement. Make the link anyway?")) return "";
    const id = pid, old = approval, rs = reqs.map(r => ({ ...r })), shown = { ...agreementOf(rs, yourName, clientWho, pname, book.deal, book.assume), kind: kindName, lang }, deal = book.deal, base = inForce(book)?.id ?? null;
    // The old link is replaced in one step, so the client can never say yes to both.
    const r = await createLink(withLang({ ...shown, budget: "" }, lang), old?.status === "pending" ? old : undefined, `${id}.${base ?? "first"}`);
    if (failed(r)) return r.error;
    if (pidRef.current !== id) { void stopLink("approvals", r.token, r.key, false, id); return ""; }
    setApproval({ token: r.token, key: r.key, at: Date.now(), reqs: rs, shown, deal, base, lang, status: "pending" });
    return "";
  }
  const linkStale = !!approval && (approval.status === "pending" && !!approval.lang && approval.lang !== lang) || !!approval && (scopeOf(approval.reqs) !== scopeOf(reqs) || (!!approval.deal && termsOf(approval.deal) !== termsOf(book.deal)) || (!!approval.shown && JSON.stringify(approval.shown.assumed) !== JSON.stringify(agreementOf(reqs, "", "", "", book.deal, book.assume).assumed)));

  /** Opens a fresh copy of the made-up project. An older copy is thrown away, so it always starts the same. */
  function openExample() {
    for (const p of listProjects(DRAFTS)) if (isExample(p.id)) deleteProject(p.id, DRAFTS);
    const p = exampleProject(); saveDraft(p);
    try { sessionStorage.setItem("briefready.typing.extra." + p.id, EXAMPLE_EXTRA); } catch { /* the box stays empty */ }
    openProject(p.id, "3");
  }
  // The tour goes the same way as a real project: message, findings, questions, reply, agreement, extra work.
  // It runs on a made-up client with the built-in rules only, so it is the same every time and needs no server.
  const TOUR_CHAT = SAMPLES.find(x => x.label === "WhatsApp chat")!.text;
  function startTour() { const mine = started ? "" : draft; toMessage(""); beforeTour.current = mine; setTourPlay(false); setTour(0); }
  /** The page with the message box, with this text in it. */
  function toMessage(text: string) { if (started || view !== (session ? "about" : "home")) goHome(session ? "about" : "home"); setExclude([]); setFrom(""); setMe(""); setDraft(text); }
  /** Writes the message into the box the way a paste arrives: quickly, line by line. */
  function typeIn(text: string) {
    clearInterval(typing.current); if (still()) return setDraft(text);
    const lines = text.split("\n"); let i = 0; setDraft("");
    typing.current = window.setInterval(() => { i++; setDraft(lines.slice(0, i).join("\n")); if (i >= lines.length) clearInterval(typing.current); }, 220);
  }
  function endTour(own: boolean) {
    clearInterval(typing.current); setTour(null); setTourPlay(false);
    if (own) goHome(session ? "about" : "home");
    if (own || !started) { setDraft(beforeTour.current); if (session && !own) goHome(); }
    if (own) setTimeout(toMessageBox, 80);
  }
  function moveTour(to: number) {
    if (tour === null) return;
    const s = STOPS[to]; clearInterval(typing.current); setToast(null);
    if (!s.step) { if (to === 0) toMessage(""); else if (s.act === "paste" && to > tour) typeIn(TOUR_CHAT); else toMessage(TOUR_CHAT); setTour(to); return; }
    if (to < tour) { if (STOPS[tour].act === "reply" || STOPS[tour].act === "approve") undo(); }
    else if (s.act === "read") start(TOUR_CHAT, false, false);
    else if (s.act === "reply") applyReply(REPLIES.ecommerce, "Applied the reply", false);
    else if (s.act === "price") setBook(b => (b.deal.price ? b : { ...b, deal: { ...b.deal, price: { kind: "fixed", minor: 4000000, cur: "INR" } } }));
    else if (s.act === "approve") {
      remember("Approved the scope"); const rs = reqs.map(r => ({ ...r })), deal: Deal = book.deal.price ? book.deal : { ...book.deal, price: { kind: "fixed", minor: 4000000, cur: "INR" } };
      setBook(b => ({ ...b, deal })); approve("tour", { at: stamp(), how: "told", reqs: rs, deal, agreement: agreementOf(rs, yourName, clientWho, pname, deal, book.assume) });
    }
    else if (s.act === "extra") { try { sessionStorage.setItem("briefready.typing.extra." + pid, CHANGE_SAMPLES.ecommerce); } catch { /* the box stays empty */ } }
    setToast(null); setPart(s.part ?? {}); setTab(tabOf(String(s.step))); setTour(to);
  }
  useEffect(keepScroll, []);
  const goToRef = useRef(goTo); goToRef.current = goTo;
  useEffect(() => { const f = () => { clearInterval(typing.current); setTour(null); returned(); goToRef.current(location.hash); }; window.addEventListener("popstate", f); return () => window.removeEventListener("popstate", f); }, []);
  useEffect(() => {
    if (authFor !== null || wanted || appHash(location.hash) === here) return;
    visit(here || location.pathname + location.search);
  }, [here, authFor, wanted]);
  useEffect(() => {
    if (!wanted || (session && load === "loading")) return;
    setWanted(null); goToRef.current(projectHash(wanted.id, wanted.step, wanted.part));
  }, [wanted, session, load]);
  useEffect(() => { setTyped(started ? "" : draft); }, [started, draft]); // eslint-disable-line react-hooks/exhaustive-deps

  const score = useMemo(() => readiness(reqs, type, weights), [reqs, type, weights]);
  const stepNow = stepOf(tab);
  useEffect(() => { if (started && !returning()) window.scrollTo({ top: 0, behavior: "smooth" }); }, [stepNow, tab === "limits"]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!started || !pid) return;
    const p: Project = { id: pid, name: pname.trim() || "Untitled project", updated: Date.now(), score: score.value, raw, me: chat?.me ?? me, exclude, from, replies, typeOv, weights, signed, reqs, removed, done: [...done], asks: { extra: extraQs, gone: [...qGone], edits: qEdits, msg: msgEdit }, approval, ask, lang: langPick, book };
    const now = contentOf(p); shownAs.current = now;
    if (savedAs.current === null) { savedAs.current = now; return; } // just opened: remember, do not write
    if (now === savedAs.current) return;
    savedAs.current = now;
    // A finished tour moves to the client list at the first change. Signed in, so does a project from this device. The tour's own steps do not count.
    if (isExample(pid)) { saveDraft(p); return; } // the made-up project never joins the real ones
    if (home === "demo") { saveProject(p, DEMO); return; } // the demo stays by itself
    if (session && home !== "account" && tour === null) { deleteProject(pid, home === "device" ? DEVICE : DRAFTS); setHome("account"); saveProject(p); queueSave(p); return; }
    if (home === "none") {
      if (tour !== null) { tourPid.current = pid; saveDraft(p); return; }
      deleteProject(pid, DRAFTS); setHome("device"); saveProject(p, DEVICE); return;
    }
    if (!saveProject(p, home === "device" ? DEVICE : undefined)) note("Could not save: browser storage is full or blocked.");
    if (home === "account" && session) queueSave(p);
  }, [started, pid, pname, raw, replies, typeOv, weights, signed, reqs, removed, done, extraQs, qGone, qEdits, msgEdit, approval, ask, langPick, book, home, session]); // eslint-disable-line react-hooks/exhaustive-deps
  // The meaning check: once the AI has read the message, every clear point is looked at a second time.
  useEffect(() => {
    if (!API_URL || home === "demo" || !started || busy || tour !== null || !aiNote.startsWith("ok") || checking.current === "busy" || Date.now() < checkHold.current) return;
    const text = full, points = toCheck(reqs, text, seen.current);
    if (!points.length) { if (checking.current === "done") setChecked(n => n ?? 0); return; } // every point was already checked
    const id = runId.current;
    checking.current = "busy"; setCheckingNow(true);
    void checkMeaning(text, points.map(r => ({ id: r.id, text: r.text, quote: r.evidence!, start: r.start!, key: r.weightKey }))).then(vs => {
      checking.current = vs ? "done" : "failed"; setCheckingNow(false);
      if (id !== runId.current) return setCheckAgain(n => n + 1);
      // A check that failed says nothing about the points. They stay unchecked, and are asked again twice, later.
      if (!vs) {
        setUnchecked(points.length); const wait = 20000 * ++checkTries.current;
        if (checkTries.current > 2) { checkHold.current = Infinity; return; }
        checkHold.current = Date.now() + wait; window.setTimeout(() => setCheckAgain(n => n + 1), wait + 50); return;
      }
      // Only an answer counts. A point the AI skipped stays unchecked and is asked again, twice at most.
      const left = points.filter(r => !vs.some(v => v.id === r.id)).length; setUnchecked(left);
      if (!left) checkTries.current = 0; else { const wait = 20000 * ++checkTries.current; checkHold.current = checkTries.current > 2 ? Infinity : Date.now() + wait; if (checkTries.current <= 2) window.setTimeout(() => setCheckAgain(n => n + 1), wait + 50); }
      const byId = new Map(points.map(r => [r.id, r]));
      for (const v of vs) { const r = byId.get(v.id); if (r) seen.current.set(claimKey(r), v); }
      const looked = afterCheck(points, seen.current), n = looked.filter((r, i) => r !== points[i]).length;
      setCheckAgain(x => x + 1); // more than 60 points: the rest comes next
      setChecked(m => (m ?? 0) + n); if (n) setReqs(cur => afterCheck(cur, seen.current));
    });
  }, [started, busy, aiNote, reqs, tour, checkAgain]); // eslint-disable-line react-hooks/exhaustive-deps
  /** How many of the clear points had a second look. The rest are the goal, your own decisions and answers from a link. */
  const clear = reqs.filter(r => r.status === "Confirmed").length, twice = reqs.filter(r => r.status === "Confirmed" && seen.current.has(claimKey(r))).length;
  /** After approval the agreement shows exactly what the client approved, even if the findings are edited later. */
  const agreed = signed?.reqs ?? reqs;
  const drifted = !!signed && (scopeOf(signed.reqs) !== scopeOf(reqs) || (!!signed.deal && termsOf(signed.deal) !== termsOf(book.deal)));
  /** Older approvals did not keep the client's page, so it is worked out from their scope, with the budget named as a budget. */
  const card = useMemo(() => signed?.agreement ?? (signed ? rebuilt(agreed, yourName, clientWho, pname, signed.deal) : { ...agreementOf(agreed, yourName, clientWho, pname, book.deal, book.assume), kind: kindName }), [signed, agreed, yourName, clientWho, pname, book.deal, book.assume, kindName]);
  const talk = useMemo(() => chatLines(chat ? { msgs: chat.msgs, me: chat.me, exclude } : null, chat ? replies : [original, ...replies]), [chat, exclude, original, replies]);
  const brief = buildBrief(agreed, kindName, signed?.at, { agreement: card, n: signed?.n, by: signed?.by, method: signed?.how });
  const risks = useMemo(() => risksOf({ reqs, type, deal: book.deal, card, said: readMoney(talk), waits: book.waits, boss: bossOf(book.people), na: book.na, lines: talk }), [reqs, type, book, card, talk]);
  const checklist = useMemo(() => checklistFrom(agreed), [agreed]);
  const markOf = (id: string) => book.marks[id]?.state ?? (done.has(id) ? "sent" : "");
  const state = standing({ work: signed ? { all: checklist.length, sent: checklist.filter(c => markOf(c.id) === "sent").length, accepted: checklist.filter(c => markOf(c.id) === "accepted").length } : undefined, signed: !!signed, drifted, waiting: approval?.status === "pending" && !linkStale, changing: sent.length > 0, risks, card, empty: !reqs.some(r => r.status === "Confirmed" && r.category !== "objective") });
  const historySteps = useMemo((): Step[] => (chat ? chat.spans.map((sp): Step => ({ label: sp.msg.date ? `${sp.msg.date}, ${sp.msg.time}  ${sp.msg.sender}` : sp.msg.sender, text: sp.msg.text })).concat(replies.map((r, i) => ({ label: "Reply " + (i + 1), text: r, reply: true }))) : [{ label: "Original request", text: original }, ...replies.map((r, i) => ({ label: "Reply " + (i + 1), text: r, reply: true }))]), [chat, replies, original]);
  const changes = useMemo(() => (baseline ? diffReqs(baseline, reqs) : []), [baseline, reqs]);
  const checks = useMemo(() => Object.fromEntries(reqs.map(r => [r.id, checkEvidence(r, full)])), [reqs, full]);
  /** Every candidate question: the standard ones for open decisions, plus ones added from Read or written by the user. */
  // Two different amounts from the client must always be settled, so that question is selected by default.
  const conflictQs: Question[] = useMemo(() => pointQuestions(reqs, type), [reqs, type]);
  const allQs: Question[] = useMemo(() => [...[...questionsFor(reqs, type).filter(q => !reqs.some(r => isConflict(r) && r.weightKey && "Q-" + r.weightKey === q.id)), ...conflictQs, ...extraQs.filter(x => !conflictQs.some(c => c.id === x.id)).filter(x => !x.id.startsWith("O-") && reqs.some(r => r.id === x.reqId && r.status !== "Confirmed"))].sort((a, b) => a.priority - b.priority || (a.impact === "High" ? -1 : 0) - (b.impact === "High" ? -1 : 0)), ...extraQs.filter(x => x.id.startsWith("O-"))], [reqs, type, extraQs, conflictQs]);
  const qs: Question[] = useMemo(() => allQs.filter(q => !qGone.has(q.id)), [allQs, qGone]);
  /** A question belongs to an open point, or it is a standard one for this project type that has no finding yet. */
  const isStandard = (q: Question) => !q.id.startsWith("O-") && !reqs.some(r => r.status !== "Confirmed" && (r.id === q.reqId || "Q-" + r.weightKey === q.id));
  const unasked = reqs.filter(r => r.status !== "Confirmed" && !allQs.some(q => q.id === "Q-" + r.weightKey || q.id === "X-" + r.id || q.reqId === r.id));
  /** Ways today's rules would correct a project saved by an older version. Only applied when the user says so. */
  const fixes = useMemo(() => (busy || !original ? [] : corrections(reqs, analyze(full, offsetOf(original, replies), type, ctxRef.current).reqs, removed)), [busy, reqs, full, type, removed]); // eslint-disable-line react-hooks/exhaustive-deps
  const qidFor = (r: Requirement) => (r.weightKey && allQs.some(q => q.id === "Q-" + r.weightKey) ? "Q-" + r.weightKey : "X-" + r.id);
  const inQuestions = (r: Requirement) => { const id = qidFor(r); return allQs.some(q => q.id === id) && !qGone.has(id); };
  const toggleQ = (r: Requirement) => {
    const id = qidFor(r);
    if (!allQs.some(q => q.id === id)) { setExtraQs(x => [...x, { id, text: askFor(r), priority: r.status === "Unclear" ? 1 : 2, reqId: r.id, impact: r.status === "Unclear" ? "High" : "Medium" }]); setQGone(g => { const n = new Set(g); n.delete(id); return n; }); return; }
    setQGone(g => { const n = new Set(g); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };
  const skipQ = (r: Requirement) => { const id = qidFor(r); setQGone(g => new Set(g).add(id)); };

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
  /** Which way the user is going through the steps, so the next one comes in from that side. */
  const stepWay = useRef({ at: 0, dir: 0 }), nowAt = tab === "limits" ? -1 : stepOf(tab);
  if (stepWay.current.at !== nowAt) stepWay.current = { at: nowAt, dir: Math.sign(nowAt - stepWay.current.at) };
  undoRef.current = undo; goneRef.current = removed; pidRef.current = pid;
  const closeAuth = useCallback(() => {
    saveOnSignIn.current = false; setAuthFor(null);
    // Whoever was writing a message sees it again and can go on typing.
    setTimeout(() => { const el = document.getElementById("req") as HTMLTextAreaElement | null; if (!el?.value.trim()) return; const b = el.getBoundingClientRect(); if (b.top < 60 || b.bottom > innerHeight) el.scrollIntoView({ block: "center", behavior: "instant" }); el.focus({ preventScroll: true }); el.setSelectionRange(el.value.length, el.value.length); }, 320);
  }, []);
  // A keyboard or a screen reader starts at the project, not at the button that opened it.
  useEffect(() => { if (started && tour === null && authFor === null) document.getElementById("ptop")?.focus({ preventScroll: true }); }, [started, pid]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Opens a project at one place: a small tab, or one point. */
  const openAt = (id: string, step?: string, to?: Place) => {
    if (!openProject(id, step)) return;
    const k = PART_OF[step ?? "1"]; if (to?.part && k) setPart({ [k]: to.part } as Partial<typeof PARTS>);
    if (to?.point) { setActive(to.point); setTimeout(() => document.getElementById("f-" + to.point)?.scrollIntoView({ block: "center" }), 350); }
  };
  setApart(started ? home === "demo" : view.startsWith("demo"));
  const authDlg = authFor !== null && <Auth reason={authFor || undefined} onClose={closeAuth} demo={() => { closeAuth(); goHome("demo"); }} />;
  const acct = session && <Account email={session.user.email ?? ""} verified={!!session.user.verified} note={note} onProjects={myProjects} onSignOut={leaveAccount} />;
  const toastEl = <div className="toastbox" role="status">{toast && <div className="toast">{toast.text}{toast.undo && undos.length > 0 && <button onClick={undo}>Undo</button>}</div>}</div>;
  const tourEl = tour !== null && <Tour at={tour} play={tourPlay} setPlay={setTourPlay} next={() => moveTour(tour + 1)} back={() => moveTour(tour - 1)} close={() => endTour(false)} tryOwn={() => endTour(true)} />;
  const demo = () => { setMe(""); const t = SAMPLES.find(x => x.label === "WhatsApp chat")!.text; setDraft(t); setMe(""); setExclude([]); setFrom(""); start(t); };
  const composer = { draft, setDraft, start: () => start(), me, setMe, exclude, setExclude, from, setFrom, note, demo, whole: openExample };
  const toggleTheme = () => { const next = theme === "dark" ? "light" : "dark"; switchTheme(next, () => setTheme(next)); };
  if (wanted && !started) return <div className="boot" role="status"><span className="mark">B</span>Opening your project…</div>;
  const page = view.endsWith("money") ? "money" as const : "clients" as const;
  if (!started && view.startsWith("demo")) return (<><Projects key="demo" page={page} go={p => goHome(p === "money" ? "demo-money" : "demo")} demo={{ reset: () => { setDemoName(DEMO_ME); setDemoPs(openWorkspace(true)); note("The demo is as it was at the start"); }, exit: () => goHome("home") }} email="" verified answered={new Set()} projects={demoPs} temporary={false} load="ready" retry={() => undefined} onTour={startTour} open={openAt} composer={composer} theme={theme} toggleTheme={toggleTheme}
    device={[]} removeHere={() => undefined} addDevice={async () => undefined} signOut={() => undefined} restore={async () => false} importFile={() => undefined} exportAll={() => undefined}
    remove={removeDemo} rename={(p, name) => { saveProject({ ...p, name, updated: Date.now() }, DEMO); setDemoPs(listProjects(DEMO)); note("Renamed"); }} exportOne={p => download("briefready-demo-project.json", exportProjects([p]), "application/json")} />{toastEl}</>);
  if (!started && session && view !== "about") return (<><Projects page={page} go={p => goHome(p === "money" ? "money" : "home")} email={session.user.email ?? ""} verified={!!session.user.verified} answered={answered} projects={projects} temporary={temporary} load={load} retry={() => void loadCloud(uid.current)} onTour={startTour} open={openAt} composer={composer} theme={theme} toggleTheme={toggleTheme}
    device={device} removeHere={removeHere} addDevice={addDevice}
    remove={removeAccount} rename={(p, name) => { const q = { ...p, name, updated: Date.now() }; if (!saveProject(q)) return note("This browser has no space left, so the name was not changed."); queueSave(q); setProjects(listProjects()); note("Renamed"); }}
    exportOne={p => download("briefready-project.json", exportProjects([p]), "application/json")}
    signOut={leaveAccount}
    restore={restoreCopy}
    exportAll={() => download("briefready-projects.json", exportProjects(), "application/json")}
    importFile={async f => { if (!f) return; const r = importProjects(await f.text()); if (!r) return note("That file is not a BriefReady backup."); if (r.demo && !r.restored.length) return note("That file holds demo projects. They are made up, so they are not added to your own."); r.restored.forEach(bringBack); setProjects(listProjects()); note(r.lost ? `${r.restored.length} restored, ${r.lost} not. This browser is full, or the list already has 200 projects. Delete some and try again.` : r.restored.length ? `${r.restored.length} project${r.restored.length === 1 ? "" : "s"} restored.${r.kept ? ` ${r.kept} already here and newer, so kept.` : ""}` : r.kept ? "Everything in that backup is already here." : "That backup has no projects in it."); }} />{toastEl}</>);
  // Without an account every page works too, with the projects of this browser.
  if (!started && !session && !authDlg && (view === "clients" || view === "money")) return (<><Projects key="guest" page={page} go={goHome} guest={{ signIn: () => askSignIn(), home: () => goHome("home"), demo: () => goHome("demo") }} email="" verified answered={new Set()} projects={device} temporary={false} load="ready" retry={() => undefined} onTour={startTour} open={openAt} composer={composer} theme={theme} toggleTheme={toggleTheme}
    device={[]} removeHere={removeHere} addDevice={async () => undefined} signOut={() => undefined} restore={async () => false}
    remove={p => removeHere(p.id)} rename={(p, name) => { if (!saveProject({ ...p, name, updated: Date.now() }, DEVICE)) return note("This browser has no space left, so the name was not changed."); setDevice(listProjects(DEVICE)); note("Renamed"); }}
    exportOne={p => download("briefready-project.json", exportProjects([p]), "application/json")} exportAll={() => download("briefready-projects.json", exportProjects(listProjects(DEVICE)), "application/json")}
    importFile={async f => { if (!f) return; const r = importProjects(await f.text()); if (!r) return note("That file is not a BriefReady backup."); setDevice(listProjects(DEVICE)); note(r.restored.length ? `${r.restored.length} project${r.restored.length === 1 ? "" : "s"} restored.` : r.demo ? "That file holds demo projects. They are made up, so they are not added to your own." : r.lost ? "This browser has no space left, so nothing was restored." : "Everything in that backup is already here."); }} />{toastEl}{tourEl}</>);
  if (!started && authDlg) return <>{authDlg}{toastEl}</>; // nothing behind the sign-in page can take focus
  if (!started) return (<><Landing tour={startTour} draft={draft} setDraft={setDraft} start={() => start()} demo={demo} whole={openExample} demoSpace={() => goHome("demo")} me={me} setMe={setMe} exclude={exclude} setExclude={setExclude} from={from} setFrom={setFrom} note={note} account={acct || null} onSignIn={() => askSignIn()} onClients={() => goHome(session ? "home" : "clients")} theme={theme} toggleTheme={toggleTheme} />{authDlg}{toastEl}{tourEl}</>);

  return (
    <div className="app enter">
      <main className="ws wsx" data-step={tab === "limits" ? undefined : stepOf(tab) + 1} style={authDlg ? { visibility: "hidden" } : undefined}>
        <Rail onTour={startTour} active={tab === "limits" ? "score" : "project"} theme={theme} toggleTheme={toggleTheme}
          onHome={() => goHome()} onClients={() => (home === "demo" || session ? goHome() : goHome("clients"))} onMoney={() => goHome(home === "demo" ? "demo-money" : "money")}
          onNew={() => { goHome("home"); setTimeout(toMessageBox, 80); }}
          onScore={() => setTab(tab === "limits" ? "review" : "limits")}
          account={session ? <Account email={session.user.email ?? ""} verified={!!session.user.verified} note={note} onProjects={myProjects} onSignOut={leaveAccount} compact /> : undefined} onSignIn={() => askSignIn()} />
        <header className="ch">
          <div className="chtop">
            <span className="iav" aria-hidden="true">{(pname || "P")[0].toUpperCase()}</span>
            <div className="phn"><label className="vh" htmlFor="pname">Project name</label><NameBox value={pname} set={setPname} />
              <small aria-live="polite">{home === "demo" ? <span className="dsay">Demo, only in this browser</span> : isExample(pid) ? "Example, not saved with your projects" : home === "none" ? "Tour, not saved" : home === "device" ? <span className="savd">Saved on this device</span> : sync === "saving" ? "Saving…" : sync === "failed" ? "Not saved to your account yet" : <span className="savd">Saved</span>}
                {lifeOf(book) ? <><i>. </i>{lifeOf(book)!.label}</> : null}{signed ? <><i>. </i>Approved {signed.at.replace(/,.*$/, "")}</> : null}{!lifeOf(book) && original && !(signed && qs.length > 0 && state === "Some points are still open") ? <><i>. </i>{state}</> : null}<span className="aist" title="The second look covers the clear points with a quote. Your goal, what you decided yourself and answers from a link are not part of it.">{busy ? ". Reading with AI…" : aiNote.startsWith("off") ? ". AI is offline" : aiNote.startsWith("ok") ? (unchecked ? `. Read by AI. ${unchecked} not double-checked` : checked === null ? ". Read by AI" : checked ? `. Double check: ${checked} to ask, ${twice} clear` : `. AI double-checked ${twice} of ${clear} clear points`) : ""}</span></small></div>
            <Ready approved={!!signed} value={score.value} reqs={reqs} pid={pid} open={() => setTab("limits")} left={signed && !drifted && !noJob ? qs.length : 0} ask={() => setTab(STEPS[1].tabs[0][0])} />
            {home === "device" && !session ? <button className="rbtn" onClick={() => askSignIn("Sign in and this project is added to your account.", true)}>Sign in to back up</button>
              : home !== "account" && home !== "demo" && !isExample(pid) ? <button className="rbtn" onClick={keepOpenProject}>{session ? "Save to my account" : "Save a copy"}</button>
              : sync === "failed" ? <button className="rbtn" onClick={() => void retrySaves(pendingIds())}>Try syncing again</button> : null}
            <details className="exp opts" onToggle={e => { const m = e.currentTarget.querySelector<HTMLElement>(".menu"); if (e.currentTarget.open && m) m.style.setProperty("--room", Math.max(150, innerHeight - m.getBoundingClientRect().top - 10) + "px"); }}><summary>Options</summary><div className="menu" onClick={e => { if ((e.target as HTMLElement).closest("button")) e.currentTarget.parentElement?.removeAttribute("open"); }}>
              <button className="onsmall" onClick={() => setTab("limits")}>How the score works</button>
              <label className="optt" htmlFor="pt">Project type</label><select id="pt" value={type} onChange={e => changeType(e.target.value)}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              {undos.length > 0 && <button onClick={undo} title="Ctrl + Z">Undo: {undos[undos.length - 1].label.toLowerCase()}</button>}
              {API_URL && home !== "demo" && !busy && !aiNote.startsWith("ok") && <button onClick={recheck}>{aiNote ? "Try the AI again" : "Check again with AI"}</button>}
              {aiNote.startsWith("off") && !busy && <p>AI is offline, so built-in rules were used. {aiNote.slice(4)}</p>}
              <hr />
              <button onClick={() => copy(brief, note)}>Copy brief</button>
              <button disabled={!qs.length} onClick={() => copy(questionsText(qs.map(q => ({ ...q, text: qEdits[q.id] ?? q.text }))), note)}>Copy questions</button>
              <button onClick={() => download("brief.md", brief, "text/markdown")}>Download brief</button>
              <button onClick={() => download("analysis.json", JSON.stringify({ projectType: type, readiness: score.value, requirements: reqs, questions: qs }, null, 2), "application/json")}>Download data</button>
              <button onClick={() => { setPaper("brief"); setTab("brief"); printPage(pname + " brief"); }}>Print the full brief or save it as PDF</button>
              {home === "device" && <button className="danger" onClick={() => removeHere(pid)}>Delete project</button>}
              {home === "demo" && <button className="danger" onClick={() => { const p = listProjects(DEMO).find(x => x.id === pid); if (p) removeDemo(p); }}>Delete project</button>}
              {home === "account" && session && <button className="danger" onClick={() => { const p = listProjects().find(x => x.id === pid); if (p) void removeAccount(p); }}>Delete project</button>}</div></details>
          </div>
          <StepBar steps={STEPS} at={stepOf(tab)} go={i => setTab(STEPS[i].tabs[0][0])} asks={noJob ? 0 : qs.length} signed={!!signed} />
        </header>
        <section className="main" aria-label="Analysis">
          {home === "demo" && tab !== "limits" && <aside className="dbar strip" aria-label="Demo"><span>Made-up client.<em> Nothing leaves this browser.</em></span><button onClick={() => goHome("demo")}>All demo clients</button><button onClick={() => goHome("home")}>Leave</button></aside>}
          {isExample(pid) && tab !== "limits" && <aside className="example" aria-label="Made-up example"><p><b>A made-up project.</b> Nobody here is real, and nothing is sent to anyone.</p>
            <div>{([["The agreement", () => { setPart({ approve: "card" }); setTab("brief"); }], ["The photos came late", () => { setPart({ approve: "list" }); setTab("brief"); }], ["She asks for more", () => { setPart({ extra: "new" }); setTab("scope"); }], ["Start again", openExample]] as [string, () => void][]).map(([t, f]) => <button key={t} className="link" onClick={f}>{t}</button>)}</div></aside>}
          {tab === "limits" && <button className="link backto" onClick={() => stepBack(() => setTab("review"))}>← Back to the project</button>}
          <h1 id="ptop" tabIndex={-1} className={tab === "limits" ? "lh" : "vh"}>{tab === "limits" ? "How the score works" : STEPS[stepOf(tab)]?.label}</h1>
          {!noJob && !busy && reqs.length > 0 && reqs.every(r => !r.evidence && r.manual === undefined) && <p className="snote warn" role="status">Nothing about a project was found in this message. Check that you pasted the right text, or ask the questions below.</p>}
          <OldLinks pid={pid} shown={[...(approval?.status === "pending" ? [approval.token] : []), ...(ask?.status === "pending" ? [ask.token] : []), ...sent.map(o => o.token!)]} />
          {injection && <p className="snote warn" role="alert">The message tried to give the tool instructions. They were ignored.</p>}
          {found.length > 0 && <p className="snote warn" role="status">This message has {named(found)} in it. It stays out of the AI, the links and the agreement. <button className="link" onClick={hidePrivate}>Hide it here too</button></p>}
          {signed && stepOf(tab) === 2 && parts.approve !== "list" ? <div className="next" role="status"><p><b>Next step.</b> The agreement is approved. Tick off the work and note the payments as they come in.{!drifted && qs.length > 0 && <> {qs.length === 1 ? "1 point is" : `${qs.length} points are`} still open. The agreed price and date stay the same unless the client approves a change.</>}</p><button className="btn primary sm" onClick={() => setPart({ approve: "list" })}>Checklist and payments</button></div>
            : !noJob && tab !== "limits" && tab !== "review" && stepOf(tab) !== 1 && <NextStep reqs={reqs} qs={qs.length} replies={replies.length} signed={!!signed} tab={tab} go={setTab} />}
          {tab === "review" && <Reading busy={busy} checking={checkingNow} points={reqs.filter(r => r.status !== "Missing").length} />}
          {tab === "review" && aiNote.startsWith("off") && !busy && tour === null && replies.length === 0 && <p className="airest">The AI could not be reached, so the built-in rules read this message. <button className="link" onClick={recheck}>Try the AI again</button></p>}
          {noJob && tab !== "limits" ? <section className="rpanel nojob" role="status"><h2 className="rph">This does not look like a project message</h2><p className="rsub">There is no work, price or feature in it, so there is nothing to ask or agree on yet. The message says: “{original.trim()}”</p>
            <div className="rbar"><button className="btn primary" onClick={() => { goHome("home"); setTimeout(toMessageBox, 80); }}>Paste another message</button><button className="rbtn" onClick={() => { setAsJob(pid); recheck(); }}>It is about a project, read it anyway</button></div></section> :
          <div className="stepin" key={tab === "limits" ? "limits" : stepOf(tab)} data-dir={stepWay.current.dir}>
          {tab === "review" && <Tabs label="Read" on={parts.read} pick={read => { setActive(null); setPart({ read }); }} items={[["open", "Still open", reqs.filter(r => r.status !== "Confirmed").length], ["agreed", "Clear from message", reqs.filter(r => r.status === "Confirmed").length], ["message", "Message"], ["map", "Word map"]]} />}
          {tab === "review" && parts.read === "map" && <Threads full={full} originalLength={original.length} sep={SEP} spans={chat?.spans} who={clientWho} reqs={reqs} active={active} setActive={setActive} asked={inQuestions} ask={toggleQ} />}
          {tab === "review" && parts.read !== "map" && <ReadView view={parts.read} full={full} originalLength={original.length} sep={SEP} chatSpans={chat?.spans} who={clientWho} reqs={reqs} edit={editReqs} fixes={fixes} applyFixes={() => { stopAi(); editReqs("Corrected the saved findings", rs => applyCorrections(rs, fixes)); }} locked={!!signed} active={active} setActive={setActive} checks={checks} allQs={allQs} qGone={qGone} inQuestions={inQuestions} toggleQ={toggleQ} skipQ={skipQ} questions={qs.length} onAsk={() => { setPart({ ask: "pick" }); setTab("questions"); }} onAgreement={() => { setPart({ approve: "card" }); setTab("brief"); }} />}
          {stepOf(tab) === 1 && (<div className="pane flow">
            {(() => { const msg = msgEdit ?? `${say(lang, "Hi{0}, thanks for your message! Before I send the quote, could you confirm a few things?", clientWho && clientWho !== "the client" ? " " + clientWho : "")}\n\n${qs.map((q, i) => `${i + 1}. ${known(textOf(q), lang) ?? textOf(q)}`).join("\n")}\n\n${say(lang, "Thanks!")}`; return (
              <AskView part={parts.ask} setPart={ask => setPart({ ask })} top={<Stairs open={tour !== null} reqs={reqs} type={type} weights={weights} questions={allQs} picked={id => !qGone.has(id)}
                pickOnly={ids => { setQGone(new Set(allQs.filter(q => !q.id.startsWith("O-") && !ids.includes(q.id)).map(q => q.id))); note("Only the two most useful questions are ticked" + (allQs.some(q => q.id.startsWith("O-")) ? ", plus your own" : "")); }}
                pickAll={() => { setQGone(new Set()); note("All questions are ticked"); }}
                focus={id => { const el = document.getElementById("q-" + id); el?.scrollIntoView({ behavior: "smooth", block: "center" }); el?.querySelector("textarea")?.focus({ preventScroll: true }); }} />} isStandard={isStandard} kind={TYPES.find(t => t[0] === type)?.[1] ?? type} unasked={unasked} askAll={() => unasked.forEach(toggleQ)} allQs={allQs} qGone={qGone} setQGone={setQGone} qEdits={qEdits} setQEdits={setQEdits} who={clientWho}
                addOwn={t => setExtraQs(x => [...x, { id: "O-" + Date.now().toString(36), text: t, priority: 2, reqId: "", impact: undefined }])}
                removeOwn={id => setExtraQs(x => x.filter(q => q.id !== id))}
                waiting={ask?.status === "pending"} onApproval={() => { setPart({ approve: "card" }); setTab("brief"); }} msg={msg} setMsg={setMsgEdit} resetMsg={() => setMsgEdit(null)} edited={msgEdit !== null}
                share={<Share text={msg} subject="A few questions about your project" note={note} />}
                link={<AskPanel demo={home === "demo"} key={ask?.token ?? "none"} link={ask} count={qs.length} who={clientWho} note={note} lang={lang} setLang={setLangPick}
                  yourName={yourName} setYourName={nameMe}
                  stale={ask?.status === "pending" && (ask.lang !== lang || JSON.stringify(ask.asked.map(q => q.text)) !== JSON.stringify(askedFrom(qs, textOf, reqs).slice(0, 40).map(q => q.text)))}
                  create={makeAsk} withdraw={dropAsk} onSeeAnswers={() => setPart({ ask: "reply" })}
                  again={askGone ? () => addAnswers(ask!, [ask!.reply!], ask!.name ?? "The client") : undefined} />} />); })()}
            {parts.ask === "reply" && <section className="fs" id="reply">{ask?.status === "done" && ask.reply && !askGone && <LinkAnswers link={ask} />}<h2>{ask?.status === "done" && !askGone ? "Did they write something else too?" : "Paste the client’s reply"}</h2>
              <Loop key={pid} id={pid} type={type} note={note} replies={replies} changes={changes} onApply={applyReply} onReset={() => { remember("Removed all replies"); run(original, [], typeOv, reqs.filter(r => r.manual !== undefined && r.source !== "client_clarification"), removed); setBaseline(null); setScoreFrom(null); note("Removed all replies", true); }} score={score} from={scoreFrom} />
            </section>}
          </div>)}
          {stepOf(tab) === 2 && (() => { const smsg = signEdit ?? signoffText(card); return (
            <Approve part={parts.approve} setPart={approve => setPart({ approve })} reqs={agreed} drifted={drifted} onAsk={() => setTab("questions")} onProof={() => { setPart({ read: "map" }); setTab("review"); }} who={clientWho} project={pname} kind={TYPES.find(t => t[0] === type)?.[1] ?? type} yourName={yourName} setYourName={nameMe}
              signedAt={signed?.at} signedBy={signed?.by} shown={signed?.agreement} deal={signed ? signed.deal ?? bookOf(undefined).deal : book.deal} edits={signed ? {} : book.assume} how={signed?.how} version={signed ? signed.n : (inForce(book)?.n ?? 0) + 1}
              terms={<TermsEdit key={pid} deal={book.deal} set={deal => setBook(b => ({ ...b, deal }))} lines={talk} reqs={reqs} edits={book.assume} setEdits={assume => setBook(b => ({ ...b, assume }))} who={clientWho === "the client" ? "The client" : clientWho} />}
              link={<LinkPanel demo={home === "demo"} key={approval?.token ?? "none"} lang={lang} setLang={setLangPick} link={approval} stale={linkStale} who={clientWho} project={pname} yourName={yourName} create={makeLink} withdraw={dropLink} note={note}
                useNote={t => { if (applyReply(t, "Applied the change request")) setTab("questions"); }} />}
              msg={smsg} setMsg={setSignEdit} resetMsg={() => setSignEdit(null)} edited={signEdit !== null}
              share={stop && !signed ? <p className="twarn" role="alert">{stop} <button className="link" onClick={moneyOk}>Go to the price</button></p> : <>{lang !== "en" && <p className="hint">This message is in English. The link opens in {lang === "hi" ? "Hindi" : "Telugu"} for the client.</p>}<Share text={smsg} subject="Please confirm the project scope" note={note} primary="Copy" /></>}
              onPrint={() => { if (!signed && !moneyOk()) return; setPaper("card"); printPage(pname + " agreement"); }}
              onLock={async how => { if (!moneyOk()) return; if (reqs.some(isConflict) && !confirm("The client gave conflicting answers that are still open. Lock the scope anyway?")) return; if (!(await endLink())) return; remember("Approved the scope"); const rs = reqs.map(r => ({ ...r })); approve("m-" + Date.now().toString(36), { at: stamp(), how, reqs: rs, deal: book.deal, agreement: card }); note("Scope approved and locked", true); }}
              onUnlock={async () => { if (sent.length && !confirm("You have sent the client a change that is still open. Unlocking cancels that link. Unlock anyway?")) return; const id = pid, was = await Promise.all(sent.map(o => stopLink("approvals", o.token!, o.key!, false))); if (pidRef.current !== id) return; if (was.includes("answered")) return note("The client has just answered your change. Look at that answer first."); remember("Unlocked the scope"); setBook(b => ({ ...b, orders: b.orders.map(x => (sent.some(o => o.id === x.id) && x.state === "sent" ? { ...x, state: "withdrawn" } : x)) })); setSigned(undefined); note("Unlocked. The approved version stays in force until the client says yes again.", true); }}
              onBack={!signed && inForce(book) ? async () => { if (!(await endLink())) return; const v = inForce(book)!; remember("Went back to the approved version"); clearBoxes(); stopAi(); setReqs(v.reqs.map(r => ({ ...r }))); if (v.deal) setBook(b => ({ ...b, deal: { ...v.deal!, pays: withRecords(v.deal!.pays, b.deal.pays, amountsOf(b.deal)) } })); setSigned({ at: v.at, reqs: v.reqs, by: v.by, how: v.method, deal: v.deal, agreement: v.agreement, n: v.n }); note("Back to the approved version", true); } : undefined}
              checks={signed ? undefined : <Checks risks={risks} people={chat ? [...new Set(chat.spans.map(s => s.msg.sender))] : []} boss={bossOf(book.people)} setBoss={n => setBook(b => ({ ...b, people: [...b.people.filter(p => p.role !== FINAL), ...(n ? [{ name: n, role: FINAL, about: [] }] : [])] }))}
                skipped={Object.keys(book.na).length} onUnskip={() => setBook(b => ({ ...b, na: {} }))} onSkip={r => setBook(b => ({ ...b, na: { ...b.na, [r.id]: r.text } }))}
                onAct={r => { if (r.act === "price") { document.querySelector(".terms")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; } if (r.ask && !extraQs.some(q => q.id === "O-" + r.id)) { setExtraQs(x => [...x, { id: "O-" + r.id, text: r.ask!, priority: 2, reqId: "", impact: undefined }]); note("Added to your questions"); } setPart({ ask: "pick" }); setTab("questions"); }} />}
              briefView={<BriefView text={brief} signedAt={signed?.at} />}
              checklist={signed ? <>
                <Deliver items={checklist} book={book} set={setBook} done={done} setDone={(id, on) => setDone(s => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n; })} who={clientWho} copy={t => copy(t, note)} ask={askHandin} cancel={() => handed.forEach(h => void stopLink("approvals", h.token, h.key, true))} project={pname} lang={lang} note={note} />
                {reminders(card).length > 0 && <section className="fs"><h2>Keep in mind</h2><ul className="minds">{reminders(card).map(x => <li key={x}>{x}</li>)}</ul></section>}
                <Payments book={book} set={setBook} who={clientWho} copy={t => copy(t, note)} />
                <Waits book={book} set={setBook} who={clientWho} date={card.date} provides={card.provides} copy={t => copy(t, note)} propose={(d, why) => void proposeDate(d, why)} locked={!drifted} />
                <Finish type={type} book={book} set={setBook} who={clientWho} waiting={checklist.some(c => book.marks[c.id]?.state !== "accepted") ? "Some parts are not accepted by the client yet." : ""} />
              </> : null} />); })()}
          {stepOf(tab) === 3 && (<div className="pane flow wide">
            <Tabs label="Extra work" on={parts.extra} pick={extra => setPart({ extra })} items={[["new", "New request"], ["story", "Project story"], ["history", "What changed"]]} />
            {parts.extra === "new" && <Extra key={pid} note={note} id={pid} onAsked={setAsked} reqs={signed?.reqs ?? reqs} type={type} who={clientWho} signedAt={signed?.at} sample={CHANGE_SAMPLES[type] ?? CHANGE_SAMPLE}
              share={t => <Share text={t} subject="About the changes to your project" note={note} primary="Copy" />}
              book={book} setBook={setBook} date={card.date} offer={(fs, m, d: Draft) => propose(book, fs, m, d, names(), {})} sendOrder={sendOrder} answerOrder={recordOrder} cancelOrder={cancelOrder} linkText={linkText}
              onDraft={(m, fs) => { const base = applyReply(m, "Added to the draft", false); if (base) setReqs(cur => afterChange(cur.length ? cur : base, fs.filter(f => f.kind !== "changed" && f.kind !== "settled"), "d" + Date.now().toString(36))); }} />}
            {parts.extra === "story" && <Life steps={historySteps} type={type} weights={weights} score={signed ? readiness(signed.reqs, type, weights).value : score.value} signedAt={signed?.at} who={clientWho} asked={asked} offers={book.orders.filter(o => o.state !== "withdrawn").map(o => ({ id: o.id, title: o.title, tone: o.state === "approved" ? "ok" as const : "mid" as const, sub: o.state === "approved" ? `Agreed${o.next?.agreement.change?.cost ? ", " + o.next.agreement.change.cost : ""}` : o.state === "declined" ? "Kept as it was" : "Still open" }))} />}
            {parts.extra === "history" && <Versions book={book} print={v => { setPaper(v); printPage(`${pname} agreement version ${v.n}`); }} />}
            {parts.extra === "history" && <History steps={historySteps} reqs={reqs} type={type} weights={weights} />}
            {parts.extra === "history" && <LogList book={book} raw={raw} name={pname} who={clientWho} save={t => download("project-record.txt", t, "text/plain")} />}
          </div>)}
          {tab === "limits" && <Limits type={type} weights={weights} setWeights={setWeights} reqs={reqs} />}
          </div>}
        </section>
      </main>
      <div className="printdoc" aria-hidden="true">
        {paper === "card" ? <Paper a={card} at={signed?.at} by={signed?.by} how={signed?.how} n={signed?.n ?? (inForce(book)?.n ?? 0) + 1} /> : paper !== "brief" ? <Paper a={paper.agreement ?? rebuilt(paper.reqs, "", "", "", paper.deal)} at={paper.at} by={paper.by} how={paper.method} n={paper.n} /> : <>
        <header><b>{card.project || "Project brief"}</b><span>{card.from ? "Prepared by " + card.from + ". " : ""}{new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span><span>{signed ? "Scope confirmed by the client on " + signed.at + "." : "Draft. Not yet confirmed by the client."}</span></header>
        <pre>{brief}</pre></>}
      </div>
      {authDlg}{toastEl}
      {tourEl}
    </div>
  );
}


/** The project's name. A long one goes on in the next line, so two projects of one client can be told apart. */
function NameBox({ value, set }: { value: string; set: (s: string) => void }) {
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const f = () => fit(box.current); f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, [value]);
  return <textarea id="pname" ref={box} rows={1} value={value} title="Click to rename" onChange={e => set(e.target.value.replace(/\n/g, " "))} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} />;
}

/** One row of ways to send a message: WhatsApp, Gmail, the default mail app, or copy. All open in a new tab. */
function Share({ text, subject, note, primary = "Copy message" }: { text: string; subject: string; note: (s: string) => void; primary?: string }) {
  const gmail = "https://mail.google.com/mail/?view=cm&fs=1&su=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text);
  const [done, put] = useCopied();
  return (<div className="share">
    <button className={"btn primary cpy" + (done ? " done" : "")} onClick={() => void put(text).then(ok => note(ok ? "Copied" : "Copy failed. Select the text and copy it manually."))}><span>{primary}</span>{done && <span className="cpok"><i className="tk" aria-hidden="true" />Copied</span>}</button>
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
    <p className="hint">Paste the client’s answer. Decisions it settles become clear, with the new quote. Earlier evidence is kept. Check the new points before you send anything.</p>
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
    ["It checks words, not intent", "Every quote is confirmed to be in the message, but a real quote can still be misread. Look through step 1, Read, before you quote."],
    ["Recordings cannot be cleaned first", "Phone numbers and emails are hidden in typed text before the AI sees it. In a voice recording that is not possible, so the app asks before it sends the first one."],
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
    <details className="tfold"><summary><b>How the score is worked out</b><span>{tot ? Math.round((got / tot) * 100) : 0}%</span></summary><div>
    <p className="hint">Rules, not AI: the same messages always give the same score. Each decision this project type needs has a weight. Confirmed counts in full, Unclear counts half, Missing counts zero. You can change the weights on the Score page.</p>
    <table className="formula"><thead><tr><th>Decision</th><th>Status</th><th>Weight</th><th>Points</th></tr></thead><tbody>
      {rows.map(r => <tr key={r.label}><td>{r.label}</td><td><span className={"pill " + (r.st === "Confirmed" ? "teal" : r.st === "Unclear" ? "amber" : "rose")}>{r.st}</span></td><td>{r.w}</td><td>{r.pts}</td></tr>)}
      <tr className="tot"><td colSpan={2}>Score = {got} ÷ {tot}</td><td colSpan={2}>{tot ? Math.round((got / tot) * 100) : 0}%</td></tr>
    </tbody></table></div></details>
  </div>);
}
