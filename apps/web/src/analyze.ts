/**
 * Mock analysis engine (rule-based, runs in the browser).
 * Replace `analyze` with an API call to the backend later; the UI only depends on the
 * `Analysis` shape in types.ts. Every Confirmed/Unclear item carries an exact quote.
 */
import { FRAMEWORK, VAGUE } from "./data";
import type { Analysis, Category, Question, Requirement, Status } from "./types";

export const NON_WEB = ["logo", "app", "ml", "video", "marketing", "content"];
const MONTHS = "january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec";

function detectType(t: string): string {
  const s = t.toLowerCase();
  if (/e-?commerce|online store|sell (products|online)|shopping|clothing|store|dukaan|dukan|bechna|bechne/.test(s) && /(pay|purchase|buy|product|cart|shop|saman|samaan|order)/.test(s)) return "ecommerce";
  if (/machine learning|\bml\b|classif|predict|model that|neural|dataset/.test(s)) return "ml";
  const web = /website|web ?site|\bsite\b|web app|online store|e-?commerce/.test(s);
  if (!web && /\b(?:videos?|reels?|youtube|shoot|video editing|edit (?:my|our) videos?)\b/.test(s)) return "video";
  if (!web && /instagram|social media|facebook ads|google ads|meta ads|\bseo\b|marketing|followers|campaign|\bleads\b/.test(s)) return "marketing";
  if (/\b\d+\s*(?:blog posts?|articles?|blogs)\b|copywriting|content writ/.test(s) || (!web && /blog posts?|\barticles?\b|captions/.test(s))) return "content";
  if (/mobile app|android|\bios\b|iphone|flutter|react native|\bapp\b/.test(s) && !/web app|website/.test(s)) return "app";
  if (/logo|branding/.test(s)) return "logo";
  if (/restaurant|cafe|menu|table|dhaba|khana|hotel/.test(s)) return "restaurant";
  return "website";
}

export const TYPES = [["website","Website"],["ecommerce","E-commerce"],["restaurant","Restaurant"],["logo","Logo / design"],["app","Mobile app"],["ml","ML / data"],["video","Video / reels"],["marketing","Social media / marketing"],["content","Content writing"]] as const;

export function analyze(text: string, originalLength = text.length, typeOverride?: string): Analysis {
  const reqs: Requirement[] = [];
  let n = 0;
  const src = (i: number) => (i >= originalLength ? "client_clarification" : "original_request") as Requirement["source"];
  const add = (category: Category, label: string, status: Status, m: { index: number; len: number } | null, why: string, weightKey?: string) => {
    const quote = m ? text.slice(m.index, m.index + m.len) : undefined;
    reqs.push({ id: "R" + String(++n).padStart(2, "0"), category, text: label, status, evidence: quote, start: m?.index, end: m ? m.index + m.len : undefined, why, source: m ? src(m.index) : "original_request", weightKey });
  };
  const find = (re: RegExp, first = false) => {
    const all = [...text.matchAll(new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g"))];
    const m = first ? all[0] : all[all.length - 1]; // later client messages override earlier wording
    return m ? { index: m.index!, len: m[0].length } : null;
  };
  const type = typeOverride ?? detectType(text);
  const EXCL = /\b(?:don'?t|do not|no need for|without|no)\s+(?:need\s+|want\s+|require\s+)?(?:any\s+|a\s+|an\s+)?(customer accounts?|accounts?|log ?in|admin (?:panel|dashboard)|blog|online payments?|payments?|booking|backend|contact form)\b/gi;
  const negated = (i: number) => /\b(?:don'?t|do not|no need for|without|no|not)\s+(?:need\s+|want\s+|require\s+)?(?:any\s+|a\s+|an\s+)?$/i.test(text.slice(Math.max(0, i - 30), i));
  // Hindi / Hinglish negation after the word: "login nahi chahiye", "blog ki zarurat nahi"
  const EXCL_HI = /\b(customer accounts?|accounts?|log ?in|admin (?:panel|dashboard)|blog|online payments?|payments?|booking|backend|contact form)\s+(?:ki\s+|ka\s+|ke\s+)?(?:(?:koi\s+)?(?:zarurat|zaroorat|jarurat|jaroorat)\s+)?(?:nahi|nahin|nai|mat|nahi hai)\b(?:\s+chahiye|\s+chahie|\s+chaiye)?/gi;
  const negAfter = (i: number, len: number) => /^\s+(?:ki\s+|ka\s+|ke\s+)?(?:(?:koi\s+)?(?:zarurat|zaroorat|jarurat|jaroorat)\s+)?(?:nahi|nahin|nai|mat)\b/i.test(text.slice(i + len, i + len + 40));
  const injection = /ignore (?:all |any )?(?:the )?(?:previous|prior|above) (?:instructions|prompts?)|mark (?:every|all)[^.]{0,40}confirmed|disregard (?:the )?(?:system|previous)|\bsystem prompt\b|you are now\b/i.test(text);

  // objective
  const obj = find(/(?:e-?commerce |online )?(?:websit\w?|web app|app|application|logo|site|platform)\b/i, true);
  if (obj) add("objective", "Project objective: " + text.slice(obj.index, obj.index + obj.len), "Confirmed", obj, "The client states what they want built.");

  // logo deliverables
  if (type === "logo") {
    const num = "(?:\\d+|one|two|three|four|five|six)";
    const co = find(new RegExp("\\b" + num + "\\s+(?:logo\\s+)?concepts?\\b", "i"));
    if (co) add("deliverable", "Concepts: " + text.slice(co.index, co.index + co.len), "Confirmed", co, "The number of concepts is stated.", "concepts");
    const rv = find(new RegExp("\\b" + num + "\\s+(?:rounds? of\\s+)?revisions?(?:\\s+rounds?)?\\b", "i"));
    if (rv) add("deliverable", "Revisions: " + text.slice(rv.index, rv.index + rv.len), "Confirmed", rv, "The number of revisions is stated.", "concepts");
    const ur = find(/\b(?:own(?:ership of)?\s+(?:all\s+|the\s+|full\s+)?(?:rights?|copyright)|full rights|copyright (?:belongs|transfers?)|rights? (?:to|of) the (?:final )?logo)\b/i);
    if (ur) add("decision", "Usage rights: " + text.slice(ur.index, ur.index + ur.len), "Confirmed", ur, "Ownership of the final logo is stated.", "usage");
    const ff = find(/\b(?:svg|png|pdf|eps|ai|jpe?g)\b(?:\s*(?:,|and|&|\/)\s*(?:svg|png|pdf|eps|ai|jpe?g)\b)*/i, true);
    if (ff) add("deliverable", "File formats: " + text.slice(ff.index, ff.index + ff.len), "Confirmed", ff, "File formats are named.", "formats");
  }

  if (type === "app") {
    const pf = find(/\b(?:android|ios|iphone|both platforms|cross-platform|flutter|react native)\b(?:\s*(?:,|and|&|\/)\s*(?:android|ios|iphone))*/i, true);
    if (pf) add("decision", "Platforms: " + text.slice(pf.index, pf.index + pf.len), "Confirmed", pf, "Platforms are named.", "platform");
    const sc = find(/\b(?:screens?|features?|users? (?:can|should|must|need)|login|sign ?up|tracking|notifications?|chat|map)\b[^.]*/i, true);
    if (sc && sc.len > 12) add("deliverable", "Features: " + text.slice(sc.index, sc.index + sc.len), "Unclear", sc, "Features are mentioned but not listed as screens or priorities.", "screens");
    const be = find(/\b(?:firebase|supabase|existing api|rest api|backend (?:is|will)|node|django)\b/i, true);
    if (be) add("decision", "Backend: " + text.slice(be.index, be.index + be.len), "Confirmed", be, "A backend or API is named.", "backend");
    const st = find(/\b(?:play store|app store|publish(?:ing)? (?:it )?(?:to|on))[^.]*/i, true);
    if (st) add("decision", "Store publishing: " + text.slice(st.index, st.index + st.len), "Confirmed", st, "Publishing is addressed.", "store");
  }
  if (type === "ml") {
    const ds = find(/\b(?:\d[\d,]*\s*(?:k|rows|records|images|samples)|dataset (?:of|with|from)[^.]*|data (?:from|is in)[^.]*)/i, true);
    if (ds) add("decision", "Data: " + text.slice(ds.index, ds.index + ds.len), "Confirmed", ds, "A data source or size is stated.", "data");
    const mt = find(/\b(?:accuracy|f1|precision|recall|rmse|auc)\b[^.]{0,30}\d+(?:\.\d+)?\s*%?|\d+(?:\.\d+)?\s*%\s*(?:accuracy|precision|recall)/i, true);
    if (mt) add("decision", "Success metric: " + text.slice(mt.index, mt.index + mt.len), "Confirmed", mt, "A measurable target is stated.", "metric");
    const dp = find(/\b(?:rest api|api|dashboard|batch|embedded|on-?device)\b/i, true);
    if (dp) add("decision", "Deployment: " + text.slice(dp.index, dp.index + dp.len), "Confirmed", dp, "A usage mode is named.", "deploy");
  }

  const num = "(?:\\d+|one|two|three|four|five|six|seven|eight|ten|twelve|ek|do|teen|chaar|paanch|das)";
  const grab = (re: RegExp, cat: Category, label: string, key: string, why: string) => { const m = find(re, true); if (m) add(cat, label + ": " + text.slice(m.index, m.index + m.len), "Confirmed", m, why, key); };
  if (type === "video") {
    grab(new RegExp("\\b" + num + "\\s+(?:videos?|reels?|shorts?|clips?)\\b", "i"), "deliverable", "Number of videos", "count", "The number of videos is stated.");
    grab(/\b\d+(?:\s*(?:-|–|to)\s*\d+)?\s*(?:sec|secs|seconds|min|mins|minutes)\b/i, "deliverable", "Length", "length", "A length is stated.");
    grab(/\b(?:9:16|16:9|1:1|4:5|vertical|horizontal|square|4k|1080p)\b/i, "decision", "Format", "format", "A format is stated.");
    grab(/\b(?:royalty[- ]free|licensed|copyright[- ]free)\s+music\b|\bmusic\b[^.]{0,30}\b(?:licen[sc]e|royalty)\w*/i, "decision", "Music", "music", "Music licensing is addressed.");
  }
  if (type === "marketing") {
    grab(/\b(?:instagram|facebook|linkedin|youtube|google ads|meta ads|twitter)\b(?:\s*(?:,|and|&|\/)\s*(?:instagram|facebook|linkedin|youtube|google ads|meta ads|twitter))*/i, "decision", "Platforms", "platforms", "Platforms are named.");
    grab(/\b\d+\s*(?:posts?|reels?|creatives?|stories)\s*(?:per|a|every|\/)\s*(?:week|month|day)\b/i, "deliverable", "Output", "output", "The posting volume is stated.");
    grab(/\b\d[\d,]*\s*k?\s*(?:followers|leads|sales|clicks|enquiries|inquiries)\b/i, "decision", "Goal", "goal", "A measurable goal is stated.");
    grab(/\b\d+\s*months?\b/i, "constraint", "Duration", "duration", "A duration is stated.");
    grab(/\bad (?:spend|budget)\b[^.]{0,30}\d[\d,]*\s*k?/i, "constraint", "Ad spend", "adbudget", "Ad spend is stated separately.");
  }
  if (type === "content") {
    grab(new RegExp("\\b" + num + "\\s+(?:blog posts?|articles?|blogs?|posts?|captions?|pages? of copy)\\b", "i"), "deliverable", "Pieces", "pieces", "The number of pieces is stated.");
    grab(/\b\d[\d,]*\s*(?:-|–|to)?\s*\d*\s*words?\b/i, "deliverable", "Word count", "words", "A word count is stated.");
    grab(/\bkeywords?\b[^.\n]{3,80}|\btopics?\b\s*(?:are|:|like)[^.\n]{3,80}/i, "decision", "Topics", "topics", "Topics or keywords are given.");
    grab(/\b(?:formal|casual|conversational|witty|technical)\s+tone\b/i, "design", "Tone", "tone", "A tone is named.");
  }
  if (type === "video" || type === "content") grab(new RegExp("\\b" + num + "\\s+(?:rounds? of\\s+)?revisions?\\b", "i"), "deliverable", "Revisions", "revisions", "The number of revisions is stated.");
  if (type === "app") {
    grab(/\b(?:(?:phone\s+)?otp|google (?:login|sign[- ]?in)|phone (?:number )?login|email (?:and|&) password|social login)\b/i, "decision", "Login method", "auth", "A login method is named.");
    grab(/\bpush notifications?\b|\bnotifications?\b[^.]{0,30}\b(?:when|for|about)\b[^.]*/i, "feature", "Notifications", "notifications", "Notifications are described.");
  }

  // pages: a list of names before the word "pages" ("Home, Menu and Contact pages")
  const listed = find(/\b(?:[A-Z][\w]+,\s*){1,}[A-Z][\w]+,?\s+(?:and|&)\s+[A-Z][\w]+\s+pages\b/);
  if (listed) {
    const n = text.slice(listed.index, listed.index + listed.len).replace(/\s+pages$/i, "").split(/\s*(?:,|\band\b|&)\s*/).filter(Boolean).length;
    add("deliverable", `${n} named pages`, "Confirmed", listed, "The client names every page.", "pages");
  }
  // "Pages: home, shop, about" or "The pages are Home, Shop and Contact"
  const colon = listed ? null : find(/\bpages?\s*(?::|-|–|are|should be|will be)\s*[A-Za-z][\w ]{1,24}(?:\s*(?:,|&|\band\b)\s*[A-Za-z][\w ]{1,24})+/i);
  const colonNames = colon ? text.slice(colon.index, colon.index + colon.len).replace(/^pages?\s*(?::|-|–|are|should be|will be)\s*/i, "").split(/\s*(?:,|&|\band\b)\s*/i).filter(Boolean) : [];
  const counted = colon && /(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+$/i.test(text.slice(Math.max(0, colon.index - 8), colon.index));
  const byColon = colon && !counted && colonNames.length > 1;
  if (byColon) add("deliverable", `${colonNames.length} named pages`, "Confirmed", colon, "The client names every page.", "pages");
  const pages = listed || byColon ? null : find(/\b(exactly|around|about|approximately|lagbhag|kareeb|karib|takriban)?\s*(\w+)[- ]pag(?:es?|ess)\b(?:[:,]?\s*(?:[A-Z]\w+(?:,\s*|\s+and\s+))+[A-Z]\w+)?/i);
  if (pages) {
    const pq = text.slice(pages.index, pages.index + pages.len);
    const vague = /^\s*(around|about|approximately|lagbhag|kareeb|karib|takriban)\b/i.test(pq);
    const named = /:/.test(text.slice(pages.index, pages.index + pages.len));
    add("deliverable", vague ? "Approximate page count" : named ? `${text.slice(pages.index, pages.index + pages.len).split(":")[1].split(/\s*(?:,|\band\b)\s*/).filter(Boolean).length} named pages` : "Page count", vague || !/\b(one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|chaar|char|paanch|panch|chhe|chah|saat|aath|nau|das|\d+)\b/i.test(text.slice(pages.index, pages.index + pages.len)) ? "Unclear" : "Confirmed", pages, vague ? "Approximate. The exact count and page names are not established." : "The page count is explicit.", "pages");
  }

  // contradiction: page count vs pages listed
  if (pages) {
    const pq = text.slice(pages.index, pages.index + pages.len);
    const W2N: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, ek: 1, do: 2, teen: 3, chaar: 4, char: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10 };
    const nw = pq.match(/(\w+)[- ]pag/i)?.[1].toLowerCase() ?? "";
    const n = /^\d+$/.test(nw) ? +nw : W2N[nw];
    const after = text.slice(pages.index + pages.len, pages.index + pages.len + 200).match(/^\s*(?::|-|–|\(|like|such as)\s*([A-Z][\w ]*(?:\s*(?:,|and|&)\s*[A-Z][\w ]*)+)/);
    const named = (pq.includes(":") ? pq.slice(pq.indexOf(":") + 1) : after?.[1] ?? "").split(/\s*(?:,|\band\b|&)\s*/).map(x => x.trim()).filter(Boolean);
    if (n && named.length > 1 && named.length !== n) add("deliverable", "Page count does not match the pages listed", "Unclear", pages, `The client says ${n} pages but names ${named.length}. Ask which is right.`);
  }

  // features
  const feats: [RegExp, string][] = [
    [/online (?:table )?(?:booking|reservations?)|table (?:booking|reservations?)/i, "Online booking"],
    [/(?:make )?online payments?|pay online|payments?/i, "Online payments"],
    [/browse products?|products? dekh\w*|saman dekh\w*/i, "Product browsing"],
    [/mobile[- ]friendly|responsive/i, "Mobile-friendly layout"],
    [/contact form/i, "Contact form"],
    [/(?:user )?(?:login|sign[- ]?up|accounts?)\b/i, "User accounts"],
    [/admin (?:panel|dashboard)/i, "Admin dashboard"],
    [/\bblog\b/i, "Blog"],
  ];
  for (const [re, label] of feats) {
    const m = find(re, true);
    if (m && !negated(m.index) && !negAfter(m.index, m.len))
      add("feature", label, "Confirmed", m, label === "Online booking" ? "Requested. How it works (reservation or ordering) is still open." : "The capability is explicitly requested. Implementation details may remain open.", label === "Online payments" ? "pay" : label === "Online booking" ? "bookreq" : undefined);
  }

  for (const m of [...text.matchAll(EXCL), ...text.matchAll(EXCL_HI)]) {
    const what = m[1].toLowerCase();
    add("feature", "Excluded: " + what, "Confirmed", { index: m.index!, len: m[0].length }, "The client says they do not want this. Keep it out of the scope.", /account|log/.test(what) ? "accounts" : undefined);
  }

  // budget: the newest message group that names an amount decides it
  const AMOUNT = /(?:₹|\b(?:rs\.?|inr|usd)\s?|\$)\s?\d[\d,]*(?:\.\d+)?\s?k?/gi;
  const allAmts = [...text.matchAll(AMOUNT)];
  const marks = [...text.matchAll(/— Client reply —/g)].map(m => m.index!);
  const starts = [0, ...(marks.length ? marks : originalLength < text.length ? [originalLength] : [])];
  const groupOf = (i: number) => starts.filter(x => x <= i).length;
  const lastGroup = allAmts.length ? groupOf(allAmts[allAmts.length - 1].index!) : 0;
  const amts = allAmts.filter(m => groupOf(m.index!) === lastGroup);
  const amount = (m: RegExpMatchArray) => m[0].replace(/[^\d.k]/gi, "").toLowerCase();
  const distinct = new Set(amts.map(amount));
  const lastAmt = amts[amts.length - 1];
  const sentence = lastAmt ? text.slice(0, lastAmt.index!).split(/[.!?\n](?=\s|$)/).pop()! : "";
  const corrected = distinct.size > 1 && /\b(?:sorry|now|actually|instead|chang\w*|updat\w*|revis\w*|increas\w*|reduc\w*|correction)\b/i.test(sentence);
  if (distinct.size > 1 && !corrected) add("constraint", "Conflicting budget amounts", "Unclear", { index: amts[0].index!, len: amts[0][0].length }, "The message states different amounts (" + [...new Set(amts.map(m => m[0].trim()))].join(" vs ") + "). Ask which one applies.", "budget");
  else {
    const earlier = [...new Set(allAmts.map(m => m[0].trim()))].filter(a => lastAmt && a.replace(/[^\d.k]/gi, "").toLowerCase() !== amount(lastAmt));
    const bud = find(/(?:budget|spend|pay)[^.]*?(?:₹|\b(?:rs\.?|inr|usd)\s?|\$)\s?\d[\d,]*(?:\.\d+)?\s?k?|(?:₹|\b(?:rs\.?|inr)\s)\d[\d,]*(?:\.\d+)?\s?k?/i);
    const budHi = bud ? null : find(/(?:budget|kharcha|kharch)\b[^.\n]{0,20}?\d[\d,]*(?:\.\d+)?\s?(?:k\b|hazaar|hazar|thousand|lakh|\d{3}\b)|\d[\d,]*(?:\.\d+)?\s?(?:k|hazaar|hazar|thousand|lakh)\s+(?:rupees|rupaye|rupay|rs\b|tak|ka budget)/i);
    if (budHi) { const q = text.slice(budHi.index, budHi.index + budHi.len); add("constraint", "Budget: " + (q.match(/\d[\d,]*(?:\.\d+)?\s?(?:k\b|hazaar|hazar|thousand|lakh)?/i)?.[0].trim() ?? "stated"), "Confirmed", budHi, "A specific amount is stated.", "budget"); }
    if (bud) add("constraint", "Budget: " + (text.slice(bud.index, bud.index + bud.len).match(/(?:₹|\b(?:rs\.?|inr|usd)\s?|\$)\s?\d[\d,]*(?:\.\d+)?\s?k?/i)?.[0].trim() ?? "stated"), "Confirmed", bud, earlier.length ? `The client changed this. Earlier: ${earlier.join(", ")}.` : "A specific amount is stated.", "budget");
  }
  const t2 = text.replace(EXCL, " ");
  if (/static (?:website|site)|without (?:any )?backend|no backend/i.test(text) && /(accounts?|log ?in|sign[- ]?up|order history|payments?)/i.test(t2)) {
    const m = find(/static (?:website|site)|without (?:any )?backend|no backend/i);
    add("decision", "Possible conflict: no backend but accounts or payments requested", "Unclear", m, "Accounts and payments usually need a backend or a managed service. Ask which is allowed.");
  }

  // contradiction: no accounts, but a feature that needs one
  const noAcc = [...text.matchAll(EXCL), ...text.matchAll(EXCL_HI)].find(m => /account|log ?in/i.test(m[1]));
  const needs = find(/order history|track (?:my |their |the )?orders?|wish ?list|saved address(?:es)?|my account|loyalty points|reorder/i, true);
  if (noAcc && needs) add("decision", "Possible conflict: no accounts, but “" + text.slice(needs.index, needs.index + needs.len) + "” usually needs one", "Unclear", needs, "Ask whether customers sign in, or how this works without accounts.");

  // contradiction: two different dates in one message
  const dateRe = new RegExp(`\\b(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS})\\.?|(?:${MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?)\\b`, "gi");
  let off = 0;
  for (const para of text.split("\n\n")) {
    const ds = [...para.matchAll(dateRe)];
    const distinct = new Set(ds.map(d => d[0].toLowerCase().replace(/\W+/g, "")));
    if (distinct.size > 1 && !/instead|\bnow\b|change|actually|sorry|not .{0,20}but|postpone|prepone|launch|event|demo|review/i.test(para))
      add("date", "Two different dates in one message", "Unclear", { index: off + ds[0].index!, len: ds[0][0].length }, "The message gives " + ds.map(d => d[0]).join(" and ") + ". Ask which is the delivery date.");
    off += para.length + 2;
  }

  // dates
  const date = find(new RegExp(`(?:by|before|until|on)?\\s*(?:(?:${MONTHS})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS})\\.?(?:,?\\s+\\d{4})?)`, "i"));
  if (date) {
    const quote = text.slice(date.index, date.index + date.len).trim();
    const hasYear = /\d{4}/.test(quote);
    add("date", "Delivery date: " + quote.replace(/^(by|before|until|on)\s+/i, ""), "Confirmed", { index: date.index + (date.len - date.len + text.slice(date.index).indexOf(quote)), len: quote.length }, hasYear ? "A specific date is stated." : "A day and month are stated. The year is not.", "deadline");
  }

  // responsibilities (every mention, since later replies add more)
  for (const m of text.matchAll(/(?:i|we)(?:'ll| will)\s+(?:provide|supply|send|write|handle)[^.]*/gi)) {
    const q = m[0];
    const key = /hosting|domain/i.test(q) ? "hosting" : /image|photo|content|text|description|menu|clip|footage|video|logo|copy|product details/i.test(q) ? "content" : undefined;
    add("responsibility", "Client responsibility: " + q.replace(/^(i|we)(?:'ll| will)\s+/i, ""), "Confirmed", { index: m.index!, len: q.length }, "Responsibility is assigned explicitly.", key);
  }
  // Hindi / Hinglish responsibilities: "photos main dunga", "hum content denge"
  for (const m of text.matchAll(/(?:\b(?:main|mai|mein|hum)\s+(?:\w+\s+){0,3}?(?:de\s+)?(?:dunga|dungi|denge|bhejunga|bhejungi|bhej dunga|likhunga|likhungi|dalunga)\b[^.\n]*)|(?:\b(?:\w+\s+){1,3}(?:main|mai|hum)\s+(?:de\s+|bhej\s+)?(?:dunga|dungi|denge|bhejunga|bhejungi)\b)/gi)) {
    const q = m[0].trim();
    const key = /hosting|domain/i.test(q) ? "hosting" : /image|photo|pic|content|text|likh|menu|logo|video/i.test(q) ? "content" : undefined;
    add("responsibility", "Client responsibility: " + q, "Confirmed", { index: m.index! + (m[0].length - m[0].trimStart().length), len: q.length }, "Responsibility is assigned explicitly (Hindi).", key);
  }
  const acc = find(/accept(?:ed)?\s+(?:it\s+|the (?:site|website|work)\s+)?(?:once|when|after)[^.]*|(?:done|finished|complete)\s+(?:when|once)[^.]*/i);
  if (acc) add("decision", "Acceptance criteria stated", "Confirmed", acc, "The client says when the work counts as done.", "acceptance");
  const bk = find(/table reservations?(?: only)?|food ordering(?: only)?/i);
  if (bk && /should|only|both/i.test(text)) add("decision", "Booking type: " + text.slice(bk.index, bk.index + bk.len), "Confirmed", bk, "The client says which kind of booking.", "booking");
  const collect = find(/collect (?:their |the )?orders? from the store|(?:dukaan|dukan|store|shop) se (?:le|utha|collect)\w*|home delivery|deliver(?:y)? to (?:the )?customers?|shipping/i);
  const ships = type === "ecommerce" && !collect ? find(/\b(?:both\s+)?(?:delivery|store pick-?up|pick-?up)\s*(?:and|&|\+)\s*(?:delivery|store pick-?up|pick-?up)\b|\b(?:only\s+)?(?:store pick-?up|pick-?up|delivery)\s+only\b|\bonly\s+(?:store pick-?up|pick-?up|delivery)\b|\b(?:by|via)\s+courier\b|\bstore pick-?up\b/i) : null;
  if (ships) add("decision", "Fulfilment: " + text.slice(ships.index, ships.index + ships.len).toLowerCase(), "Confirmed", ships, "The client says how customers get their orders.", "fulfilment");
  if (collect) add("decision", /collect|se (?:le|utha)/i.test(text.slice(collect.index, collect.index + collect.len)) ? "Fulfilment: in-store collection" : "Fulfilment method mentioned", /collect|se (?:le|utha)/i.test(text.slice(collect.index, collect.index + collect.len)) ? "Confirmed" : "Unclear", collect, "Order handling is described.", "fulfilment");
  const gw = find(/razorpay|stripe|paypal|paytm|upi|cashfree|payu/i);
  if (gw) add("decision", "Payment gateway: " + text.slice(gw.index, gw.index + gw.len), "Confirmed", gw, "A gateway is named.", "gateway");
  const guest = find(/guest checkout[^.]*/i);
  if (guest) add("decision", "Guest checkout accepted", "Confirmed", guest, "Customer accounts are not required.", "accounts");

  // vague words
  for (const w of Object.keys(VAGUE)) {
    const m = find(new RegExp(`(?<!mobile[- ])\\b${w.replace("-", "[- ]")}\\b`, "i"));
    if (!m) continue;
    if (w === "around" && reqs.some(r => r.text === "Approximate page count")) continue;
    if (["asap", "quickly", "jaldi", "turant", "urgent"].includes(w)) {
      if (reqs.some(r => r.weightKey === "deadline")) continue;
      add("date", `Deadline wording: “${text.slice(m.index, m.index + m.len)}”`, "Unclear", m, VAGUE[w], "deadline");
    } else if (["affordable", "sasta", "cheap"].includes(w) && reqs.some(r => r.weightKey === "budget")) continue;
    else if (w === "around") continue;
    else add("design", `Vague wording: “${text.slice(m.index, m.index + m.len)}”`, "Unclear", m, VAGUE[w], ["affordable", "sasta", "cheap"].includes(w) ? "budget" : ["modern", "clean", "professional", "simple", "attractive", "friendly", "badhiya", "sundar", "stylish", "premium"].includes(w) ? "design" : undefined);
  }

  // missing decisions from the framework
  const covered = new Set(reqs.filter(r => r.status === "Confirmed" && r.weightKey).map(r => r.weightKey));
  const touched = new Set(reqs.filter(r => r.weightKey).map(r => r.weightKey));
  const ctx = [...FRAMEWORK.general, ...(!NON_WEB.includes(type) ? FRAMEWORK.website : []), ...(FRAMEWORK[type] ?? [])];
  const seen = new Set<string>();
  for (const d of ctx) {
    if (seen.has(d.key)) continue; seen.add(d.key);
    if (d.key === "gateway" && !/pay/i.test(text)) continue;
    if (d.key === "accounts" && covered.has("accounts")) continue;
    if (d.key === "design" && touched.has("design")) continue;
    if (d.key === "booking" && !reqs.some(r => r.weightKey === "bookreq")) continue;
    if (d.key === "menu" && touched.has("content")) continue;
    if (!touched.has(d.key)) add("decision", d.label, "Missing", null, "The request does not settle this decision.", d.key);
  }
  return { reqs, projectType: type, text, originalLength, injection };
}

export interface Score { value: number; blockers: string[]; confirmed: number; unclear: number; missing: number }
export function weightItems(type: string) {
  const items = [...FRAMEWORK.general, ...(!NON_WEB.includes(type) ? FRAMEWORK.website : []), ...(FRAMEWORK[type] ?? [])];
  return items.filter((d, i) => items.findIndex(x => x.key === d.key) === i);
}
export function readiness(reqs: Requirement[], type: string, W: Record<string, number> = {}): Score {
  const items = [...FRAMEWORK.general, ...(!NON_WEB.includes(type) ? FRAMEWORK.website : []), ...(FRAMEWORK[type] ?? [])];
  const uniq = items.filter((d, i) => items.findIndex(x => x.key === d.key) === i && !(d.key === "gateway" && !reqs.some(r => /pay/i.test(r.text))));
  let total = 0, got = 0; const blockers: string[] = [];
  for (const d of uniq) {
    const rs = reqs.filter(r => r.weightKey === d.key || (d.key === "menu" && r.weightKey === "content"));
    const s: Status = rs.some(r => r.status === "Confirmed") ? "Confirmed" : rs.some(r => r.status === "Unclear") ? "Unclear" : "Missing";
    const w = W[d.key] ?? d.weight; total += w; got += w * (s === "Confirmed" ? 1 : s === "Unclear" ? 0.5 : 0);
    if (s !== "Confirmed" && d.priority === 1) blockers.push(d.label);
  }
  const c = (s: Status) => reqs.filter(r => r.status === s).length;
  return { value: total ? Math.round((got / total) * 100) : 0, blockers, confirmed: c("Confirmed"), unclear: c("Unclear"), missing: c("Missing") };
}

export type Impact = "High" | "Medium" | "Low";
/** How much an open decision can move the quote, from its weight. */
export const impactOf = (w: number): Impact => (w >= 15 ? "High" : w >= 10 ? "Medium" : "Low");
export function questionsFor(reqs: Requirement[], type: string): Question[] {
  const items = [...FRAMEWORK.general, ...(!NON_WEB.includes(type) ? FRAMEWORK.website : []), ...(FRAMEWORK[type] ?? [])];
  const out: Question[] = [];
  for (const d of items) {
    if (out.some(q => q.id === "Q-" + d.key)) continue;
    const rs = reqs.filter(r => r.weightKey === d.key || (d.key === "menu" && r.weightKey === "content"));
    if (rs.some(r => r.status === "Confirmed")) continue;
    if (d.key === "gateway" && !reqs.some(r => /pay/i.test(r.text))) continue;
    out.push({ id: "Q-" + d.key, text: d.ask, priority: d.priority, reqId: rs[0]?.id ?? "", impact: impactOf(d.weight) });
  }
  return out.sort((a, b) => a.priority - b.priority);
}
