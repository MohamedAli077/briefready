import { analyze, readiness } from "./analyze";
import { agreementOf } from "./approval/agreement";
import { clientText, parseChat } from "./chat";
import { iso, longDate, newBook, say2, type Book, type Deal, type Pay } from "./deal/book";
import { placed, propose, settle } from "./deal/orders";
import { sortRequest } from "./deal/work";
import { DEMO_TAG, listProjects, replaceProjects, type Project } from "./store";
import { contextOf } from "./when";

/**
 * The demo workspace: eight made-up clients to look around in without an account. It has its own place in this browser,
 * so it never touches real projects, and everything in it can be changed and started again. Nobody in it is real.
 */
export const DEMO = "demo-workspace";
const TAG = DEMO_TAG, ME = "Ali";
export const isWork = (id: string) => id.startsWith(TAG);

type Say = [day: number, time: string, who: string, text: string];
interface Plan { price?: Deal["price"]; pays?: (Pick<Pay, "title" | "minor"> & { due?: number; when?: string; on?: number; got?: number })[] }
interface Spec extends Plan { key: string; client: string; name: string; type: string; chat: Say[]; /** Day of the yes. Without it nothing is agreed. */ yes?: number; closed?: number; delivery?: number; rate?: number;
  extra?: { msg: string; cost?: number; hours: number; days?: number; answer?: "yes" | "no"; day: number; paid?: number }[]; asked?: string }

const INR = (rupees: number): Deal["price"] => ({ kind: "fixed", minor: rupees * 100, cur: "INR" });
const specs = (d: (n: number) => string): Spec[] => [
  { key: "ramesh", client: "Ramesh", name: "Ramesh · clothing store", type: "ecommerce", yes: -40, rate: 60000, price: INR(40000),
    chat: [[-42, "10:02", "Ramesh", `Hi, I need an online store for my clothing shop. 6 pages. Budget is ₹40,000. Please finish by ${d(12)}.`], [-42, "10:04", "Ramesh", "Customers should pay online with Razorpay. I will send the logo and product photos."], [-42, "10:05", "Ramesh", "No blog needed."], [-42, "11:10", ME, "₹40,000 for the store, ₹15,000 as advance. Two rounds of changes are included."], [-41, "09:20", "Ramesh", "₹40,000 is fine, confirmed. Please start."]],
    pays: [{ title: "Advance", minor: 1500000, when: "Before work starts", on: -39 }, { title: "Final payment", minor: 2500000, due: 12, when: "On delivery" }],
    extra: [{ msg: "Please also add a wishlist.", cost: 800000, hours: 12, days: 3, answer: "yes", day: -15, paid: -10 }, { msg: "Can you also add a gallery page?", cost: 600000, hours: 8, answer: "no", day: -8 }] },
  { key: "priya", client: "Priya", name: "Priya · restaurant website", type: "restaurant", price: INR(25000),
    chat: [[-3, "06:15", "Priya", "Hello! Mujhe apne restaurant ke liye website chahiye. Menu, photos aur online table booking honi chahiye."], [-3, "06:16", "Priya", `Budget ₹25,000 hai. ${d(30)} tak chahiye.`], [-3, "06:18", "Priya", "Design modern aur premium hona chahiye. Login nahi chahiye."]],
    pays: [{ title: "Advance", minor: 1000000, when: "Before work starts" }, { title: "Final payment", minor: 1500000, when: "On delivery" }] },
  { key: "arjun", client: "Arjun", name: "Arjun · fitness app", type: "app", yes: -88, rate: 80000, price: INR(75000),
    chat: [[-90, "04:30", "Arjun", `I want an Android app for my gym. Members log in, see their workout plan and book a trainer. Budget is ₹75,000. Deliver by ${d(20)}.`], [-90, "04:33", "Arjun", "Only English for now. iOS later."], [-90, "05:00", ME, "₹75,000 in three parts. Play Store account in your name."], [-89, "10:00", "Arjun", "Okay, ₹75,000 confirmed. Go ahead."]],
    pays: [{ title: "First part", minor: 2500000, on: -85 }, { title: "After the test version", minor: 2500000, on: -28 }, { title: "Final payment", minor: 2500000, due: 20, when: "On delivery" }],
    extra: [{ msg: "Please also add a dark mode.", hours: 5, answer: "yes", day: -30 }, { msg: "Please also add a chat with the trainer.", cost: 1200000, hours: 16, days: 7, answer: "yes", day: -20 }] },
  { key: "sneha", client: "Sneha", name: "Sneha · bakery logo", type: "logo", yes: -130, closed: -108, rate: 50000, price: INR(12000),
    chat: [[-132, "11:00", "Sneha", "Hi! I need a logo for my bakery. Two concepts, soft colours. Budget ₹12,000."], [-132, "11:05", "Sneha", "Please send AI and PNG files at the end. For our shop board and Instagram. Deliver by " + d(-108) + "."], [-131, "12:00", ME, "₹12,000, half before I start."], [-131, "12:10", "Sneha", "₹12,000 is okay, confirmed. Start please."]],
    pays: [{ title: "Advance", minor: 600000, on: -130 }, { title: "Final payment", minor: 600000, on: -108 }], extra: [{ msg: "Please also add a business card.", hours: 3, answer: "yes", day: -115 }] },
  { key: "rahul", client: "Rahul", name: "Rahul · wedding photo website", type: "website", yes: -64, price: INR(30000),
    chat: [[-66, "09:10", "Rahul", "नमस्ते, मुझे शादी की फोटोग्राफी के लिए वेबसाइट चाहिए। गैलरी और कॉन्टैक्ट फॉर्म चाहिए। ब्लॉग नहीं चाहिए।"], [-66, "09:12", "Rahul", `बजट ₹30,000 है। 5 pages. I will send the photos and text. Deliver by ${d(-2)}.`], [-66, "10:00", ME, "₹30,000 total. ₹10,000 advance."], [-65, "09:00", "Rahul", "ठीक है, ₹30,000 confirmed."]],
    pays: [{ title: "Advance", minor: 1000000, on: -62 }, { title: "Final payment", minor: 2000000, due: -6 }] },
  { key: "kavya", client: "Kavya", name: "Kavya · Instagram posts", type: "marketing", yes: -58, rate: 40000, price: { kind: "month", minor: 600000, count: 3, cur: "INR" },
    chat: [[-60, "07:00", "Kavya", "Hi andi, naa boutique ki Instagram posts kavali. 12 posts per month. Reels vaddu."], [-60, "07:03", "Kavya", "Budget ₹6,000 per month, 3 months contract. Photos nenu pampistanu. I will approve the posts."], [-59, "08:00", ME, "₹6,000 per month for 3 months. 12 posts each month."], [-59, "08:20", "Kavya", "Sare, ₹6,000 confirmed. Start cheyyandi."]],
    pays: [{ title: "Month 1", minor: 600000, on: -50 }, { title: "Month 2", minor: 600000, due: -15, on: -14, got: 300000 }, { title: "Month 3", minor: 600000, due: 16 }] },
  { key: "daniel", client: "Daniel", name: "Daniel · portfolio website", type: "website", yes: -44, rate: 2500, price: { kind: "fixed", minor: 60000, cur: "USD" },
    chat: [[-46, "08:40", "Daniel", `Hey, I need a portfolio website with 4 pages and a contact form. My budget is $600. I need it by ${d(5)}.`], [-46, "08:42", "Daniel", "I will write all the text myself."], [-45, "09:00", ME, "$600, half now and half on delivery."], [-45, "09:30", "Daniel", "$600 confirmed, please start."]],
    pays: [{ title: "First half", minor: 30000, on: -43 }, { title: "Second half", minor: 30000, due: 5, when: "On delivery" }] },
  { key: "ananya", client: "Ananya", name: "Ananya · promo video", type: "video", yes: -26, rate: 50000, price: INR(22000),
    chat: [[-28, "05:10", "Ananya", "నమస్తే, మా కోచింగ్ సెంటర్ కోసం ఒక ప్రోమో వీడియో కావాలి. 60 సెకన్లు."], [-28, "05:12", "Ananya", `బడ్జెట్ ₹22,000. One video, 60 seconds, vertical 9:16. I will send the logo and photos. Deliver by ${d(9)}.`], [-28, "06:00", ME, "₹22,000 for one video. Half as advance."], [-27, "10:00", "Ananya", "సరే, ₹22,000 confirmed."]],
    pays: [{ title: "Advance", minor: 1100000, on: -25 }, { title: "Final payment", minor: 1100000, due: 9, when: "On delivery" }],
    extra: [{ msg: "Please also add Telugu subtitles.", cost: 400000, hours: 6, days: 2, day: -1 }], asked: "Please also add Telugu subtitles." },
];

export function demoProjects(today = new Date()): Project[] {
  const at = (n: number, h = 10) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n, h), day = (n: number) => iso(at(n)), words = (n: number) => longDate(day(n));
  const said = (n: number) => at(n).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
  return specs(words).map((s, i): Project => {
    const raw = s.chat.map(([n, time, who, text]) => { const d = at(n); return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}, ${time} am - ${who}: ${text}`; }).join("\n");
    const msgs = parseChat(raw), ct = clientText(msgs, { me: ME }), a = analyze(ct.text, ct.text.length, s.type, contextOf(msgs, ct.spans, ct.doubts));
    const pay = (p: NonNullable<Plan["pays"]>[number], k: number): Pay => ({ id: "p" + k, title: p.title, minor: p.minor, when: p.when, due: p.due === undefined ? undefined : day(p.due), state: p.got ? "partial" : p.on !== undefined ? "paid" : "unpaid", got: p.got, on: p.on === undefined ? undefined : day(p.on) });
    const deal: Deal = { price: s.price, pays: (s.pays ?? []).map(pay), costs: [], added: [], rounds: { n: 2 } };
    let book: Book = { ...newBook(), deal, rate: s.rate }, reqs = a.reqs, signed: Project["signed"], replies: string[] = [], full = ct.text;
    if (s.yes !== undefined) {
      const agreement = { ...agreementOf(reqs, ME, s.client, s.name, deal), n: 1 };
      book = say2({ ...book, versions: [{ id: "v1-" + s.key, n: 1, at: said(s.yes), ts: +at(s.yes), by: s.client, method: "message", reqs, deal, agreement, what: "First approved scope" }] }, "Version 1 approved.", "client", "message", +at(s.yes));
      signed = { at: said(s.yes), reqs, by: s.client, how: "message", deal, agreement, n: 1 };
    }
    // Extra work goes the same way as in a real project, so the agreement, the payments and the page with all money always fit together.
    (s.extra ?? []).forEach((x, k) => {
      const o = { ...propose(book, sortRequest(reqs, x.msg, s.type), x.msg, { cost: x.cost, free: !x.cost, days: x.days ?? 0, working: false, hours: x.hours }, { from: ME, who: s.client, project: s.name }, {}, `demo${k}`), ts: +at(x.day) };
      book = { ...book, orders: [...book.orders, { ...o, state: x.answer ? "sent" : "draft" }] };
      if (!x.answer) return;
      const r = settle(book, o.id, { status: x.answer, by: s.client, at: said(x.day), ts: +at(x.day), how: "message" }); book = r.book;
      if (!r.now) return;
      reqs = placed(full, r.now.reqs, o); replies = [...replies, x.msg]; full += "\n\n— Client reply —\n" + x.msg;
      signed = { at: said(x.day), reqs, by: s.client, how: "message", deal: r.now.deal, agreement: { ...r.now.agreement, n: book.versions.length }, n: book.versions.length };
      if (x.paid !== undefined) book = { ...book, deal: { ...book.deal, pays: book.deal.pays.map(p => (p.order === o.id ? { ...p, state: "paid" as const, on: day(x.paid!) } : p)) } };
    });
    if (s.closed !== undefined) book = { ...book, life: [{ id: "end", ts: +at(s.closed), kind: "closed", why: "Everything is delivered and paid." }] };
    const last = Math.max(...s.chat.map(c => c[0]), ...(s.extra ?? []).map(x => x.day));
    return { id: TAG + s.key, name: s.name, updated: Math.min(+today - (i + 1) * 60000, +at(last, 12)), score: readiness(reqs, a.projectType).value, raw, me: ME, exclude: [], from: "", replies, typeOv: s.type, weights: {}, reqs, removed: [], done: [], book, signed };
  });
}

const DAY = "briefready.demo.day";
/** The demo list. It is made fresh the first time, and again on another day, so its dates are never old. */
export function openWorkspace(fresh = false): Project[] {
  const now = iso(new Date()); let was = ""; try { was = localStorage.getItem(DAY) ?? ""; } catch { /* made fresh each time */ }
  if (!fresh && was === now) return listProjects(DEMO);
  const ps = demoProjects(); replaceProjects(ps, DEMO);
  try {
    localStorage.setItem(DAY, now);
    for (const k of Object.keys(sessionStorage)) if (k.includes(TAG)) sessionStorage.removeItem(k);
    for (const s of specs(() => "")) if (s.asked) sessionStorage.setItem(`briefready.typing.extra.${TAG}${s.key}`, s.asked);
  } catch { /* the box stays empty */ }
  return ps;
}
