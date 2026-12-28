import { LABELS, USES } from "./settle";

/**
 * Things a client says that the lists of features do not know: a cart, a map, a wish taken back in the same breath,
 * "hosting included", "the design is approved", "my boss has not said yes". Nothing said clearly should disappear.
 * The same steps are used for English, Hindi, Telugu and mixed typing.
 */
const phrase = (...xs: string[]) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${xs.join("|")})(?![\\p{L}\\p{M}])`, "iu");
export interface Seen { text: string; is: "yes" | "no" | "open" | "if"; at: number; len: number }
interface Part { s: string; at: number }

/** Sentences with their end sign. A full stop inside a number or an address does not end one. */
const lines = (t: string): (Part & { asks: boolean })[] => { const out: (Part & { asks: boolean })[] = []; let from = 0; for (const m of t.matchAll(/[.!?।](?=\s|$)|\n/g)) { out.push({ s: t.slice(from, m.index!), at: from, asks: m[0] === "?" }); from = m.index! + m[0].length; } out.push({ s: t.slice(from), at: from, asks: false }); return out.filter(l => l.s.trim() && l.s.length <= 320); };
/** A new thought inside a sentence, also without a comma: "add chat actually scrap that", "cart jodna tha ab hata do". */
const TURN = /[,;]|(?<![\p{L}\p{M}])(?:but|actually|sorry|wait|though|instead|arre?|arey|lekin|par|magar|kani|kaani|ab|abhi|now|ippudu|लेकिन|पर|मगर|अब|अरे|కానీ|ఇప్పుడు|అరె)(?![\p{L}\p{M}])/giu;
const turns = (l: Part): Part[] => { const cut = turnsAt(l); return cut.flatMap(p => { for (const m of p.s.matchAll(/(?<![\p{L}\p{M}])(?:and|aur|mariyu|और|మరియు)(?![\p{L}\p{M}])/giu)) { const a = p.s.slice(0, m.index!), b = p.s.slice(m.index!); if ([a, b].every(x => DROP.test(x) || WISH.test(x) || NOT.test(x))) return [{ s: a, at: p.at }, { s: b, at: p.at + m.index! }]; } return [p]; }); };
const turnsAt = (l: Part): Part[] => { const out: Part[] = []; let from = 0; for (const m of l.s.matchAll(TURN)) { out.push({ s: l.s.slice(from, m.index!), at: l.at + from }); from = m.index!; } out.push({ s: l.s.slice(from), at: l.at + from }); return out.filter(p => /\p{L}/u.test(p.s)); };

const NOT = phrase("not", "no", "neither", "nor", "never", "don['’]?t", "do not", "without", "\\w+n['’]t", "nahi+n?", "nhi", "nai", "mat", "नहीं", "नही", "मत", "వద్దు", "va+dh?dh?u", "voddu", "le+du", "\\S*లేదు", "\\S*కాదు", "ka+du");
const DROP = phrase("scrap", "drop", "remove", "skip", "cancel", "delete", "forget", "leave (?:out|it|that)", "take (?:out|off|it out|that out)", "never ?mind", "get rid of", "reh?n[ei] (?:do|de|dijiye)", "hata(?: ?(?:o|do|de|dena|dijiye|iye))?", "chh?od(?:o| do| dijiye)", "nika+l(?:o| do)", "te+se\\w*", "vadile\\w*", "हटा\\S*(?: (?:दो|दें|दीजिए))?", "रहने (?:दो|दें|दीजिए)", "छोड़?़?\\S*(?: (?:दो|दें))?", "निकाल\\S*", "తీసే\\S*", "తొలగి\\S*", "వదిలే\\S*");
const WISH = phrase("add", "want", "wants", "need", "needs", "include", "including", "put", "with", "must have", "should have", "ke sa+th", "के साथ", "would like", "looking for", "cha+h?iy?ey?", "chahie", "chaiye", "daa?l(?:o|na|do| do| dena| dijiye)", "jod(?:o|na|do| do| dena)", "laga(?:o|na|do| do| dena)", "rakh(?:o|na|do| do| dena)", "ka+[vw]a+l[iae]\\w*", "pett(?:u|and\\w*|ali)", "chey(?:i|yi|andi|yandi)?", "चाहिए", "चाहिये", "जोड़?़?\\S*", "डाल\\S*", "लगा\\S*", "रख\\S*", "కావాలి", "పెట్ట\\S*", "చేర్చ\\S*", "యాడ్");
const IF = phrase("if", "unless", "once", "only when", "depends", "ok(?:ay)? ante", "ante", "అంటే", "\\S*అంటేనే", "matrame", "మాత్రమే", "agar", "yadi", "unte", "ఉంటే", "ఉంటేనే", "(?:bach|mil)[aei] toh?", "(?:बच|मिल)[ाेी] तो", "tabhi", "toh? hi", "अगर", "यदि", "तभी", "तो ही", "ఒకవేళ", "\\S+(?:ితే|స్తే|కుంటే)(?:నే)?", "\\w{2,}(?:i?ste|k[ou]nte|aithe|ayite)(?:ne)?"), POLITE = phrase("if (?:possible|you can|that is ok(?:ay)?)", "ho sake toh?", "हो सके तो");
const MAYBE = phrase("whether", "or not", "ya nahi+n?", "या नहीं", "\\S*లేదో", "\\S*ఉండాలో", "\\w*le+do", "undalo", "difficult", "hard", "mushkil", "मुश्किल", "కష్టం", "kashtam", "may ?be", "perhaps", "might", "not sure", "thinking (?:about|of)", "sha+yad", "soch rah\\w*", "शायद", "सोच रह\\S*", "bahusha", "బహుశా", "ఆలోచిస్తు\\S*", "optional", "nice to have", "later", "next (?:phase|year|month)", "ba+d (?:me|mein)", "बाद में", "tarva+ta", "తర్వాత", "తరువాత");
const WHETHER = phrase("whether", "or not", "ya nahi+n?", "या नहीं", "\\S*(?:లేదో|ఉండాలో|కావాలో)", "le+do", "undalo", "kavalo");
const HYPO = phrase("(?:he|she|they|other|another|old|previous|competitors?|rivals?|friends?|cousins?|brothers?) (?:\\S+ )?(?:has|have|had|uses?|site|website|shop|app)", "(?:his|her|their) (?:site|website|shop|app)", "already (?:have|has)", "(?:is|are|was) (?:broken|slow|down|not working)");
/** A yes that was planned: "cart add karna tha", "కావాలి అనుకున్నాం". Alone it is not a wish. */
const WAS = phrase("t[aei]", "th[ai]", /* the English "the" is not the Hindi one, which ends its thought */ "the(?=\\s*(?:$|[.,;!]))", "था", "थी", "थे", "anukunn\\w*", "అనుకున్న\\S*", "wanted", "was going to", "had");

/** A bare "search" or "chat" is a feature only next to a wish or a no: "just search", "search lagao". "I will search for a designer" is not one. */
const bare = (w: string, not: string) => {
  const near = `(?:(?:the|also|a|an|any)\\s+)?`, named = "(?:search|chat|cart|filters?|maps?|gallery|blog|login|booking|reviews?|wishlist|checkout|payments?)", kar = "(?!\\s+(?:kar|che[sy]))";
  const front = `(?<=(?<![\\p{L}\\p{M}])(?:just|only|(?:must|should) have|add|include|including|needs?|wants?|with|without|no|remove|drop|skip|keep|get rid of|sirf|bas|neither|nor|required|${named}\\s*(?:,|and|or|nor|aur|mariyu|&))\\s+${near})${w}`;
  const behind = `${w}${kar}(?=\\s+(?:(?:and|or|aur|mariyu|&)\\s+\\w+\\s+)?(?:(?:is|are|both|dono|rendu|should|must|be|only)\\s+){0,3}(?:required|needed|added|included|later|stays?|remains?)(?![\\p{L}\\p{M}])|\\s+(?:(?!${named}(?!\\p{L})|kar|che[sy])[\\p{L}\\d]+\\s+){0,2}?(?:(?:aur|mariyu|and)\\s+${named}\\s+(?:(?:dono|rendu|bhi|kuda)\\s+)?)?(?:cha+h?iy?ey?|chahie|chaiye|laga\\w*|jod\\w*|daa?l\\w*|rakh\\w*|hata\\w*|ka+[vw]a+li|pett(?:u|and\\w*|ali)|nahi+n?|nhi|va+dh?dh?u|voddu)(?![\\p{L}\\p{M}]))`;
  return `(?:${front}|${behind}|${w}(?=\\s+(?:unch|undan|undal)\\w*))(?!\\s+(?:${not}))|(?<=(?<![\\p{L}\\p{M}])(?:remove|drop|skip|keep|retain|add|include)\\s+${near})${w}(?=\\s+for\\s+(?:our|my|the)\\s+(?:store|shop|site|website|app|page|products?))`;
};
const THINGS: [string, RegExp, RegExp][] = ([
  ["Shopping cart", "(?:shopping |add to )?cart(?! (?:owner|business|vendor|puller))", /cart/i, "कार्ट", "కార్ట్\\S*"],
  ["Checkout", "check ?out(?: page| form)?(?! (?:my|our|the|this|these|their|his|her|some))", /check ?out/i, "चेकआउट", "చెకౌట్"],
  ["Map", "(?:google |location )?maps?(?! (?:of|out))", /\bmaps?\b/i, "(?:गूगल )?मैप", "(?:గూగుల్ )?మ్యాప్"],
  ["Search", "(?:product |site )?search (?:bar|box|option|feature|function|button|page)|" + bare("search", "engines?|results?|rank\\w*|traffic|ads?|console|volume|terms?|history|google|online|on (?:google|insta\\w*|youtube)|for (?:us|me|my|our|a|an)|party"), /search/i, "सर्च(?: बार| बॉक्स)?", "సెర్చ్(?: బార్| బాక్స్)?"],
  ["Wishlist", "wish ?list", /wish ?list/i, "विशलिस्ट", "విష్‌?లిస్ట్"],
  ["Order tracking", "(?:order|delivery|parcel|shipment) tracking|track(?:ing)? (?:their |the )?orders?", /track/i, "ऑर्डर ट्रैकिंग", "ఆర్డర్ ట్రాకింగ్"],
  ["Coupon codes", "(?:coupon|promo|discount) codes?|coupons?", /coupon|promo code|discount code/i, "कूपन(?: कोड)?", "కూపన్(?: కోడ్)?"],
  ["Filters", "(?:product |price |size )?filters?(?: option)?", /filter/i, "फिल्टर", "ఫిల్టర్"],
  ["FAQ", "faqs?(?: page| section)?", /\bfaqs?\b/i, "एफएक्यू", "ఎఫ్ఏక్యూ"],
  ["Live chat", "live chat|chat (?:box|support|option|feature|button|window)|" + bare("chat", "with|about|on|to|over|boxe?s?|bot|now|soon|today|tomorrow|show|room"), /\bchat\b/i, "(?:लाइव )?चैट", "(?:లైవ్ )?చాట్"],
  ["Chatbot", "chat ?bot|ai bot", /chat ?bot|\bbot\b/i, "चैटबॉट", "చాట్‌?బాట్"],
  ["Forum", "forum", /forum/i, "फोरम", "ఫోరం"],
  ["Calendar", "(?:event |booking )?calendar(?! (?:design|print|days?))", /calendar/i, "कैलेंडर", "క్యాలెండర్"],
  ["Social media links", "social media (?:links?|icons?|buttons?)|(?:instagram|facebook|insta) (?:links?|icons?|buttons?|feed)", /social media|(?:insta(?:gram)?|facebook) (?:link|icon|button|feed)/i, "", ""],
  ["Image slider", "(?:image |photo |banner )?(?:slider|carousel)", /slider|carousel/i, "स्लाइडर", "స్లైడర్"],
  ["Popup", "pop ?-?up(?! (?:shop|store|stall))", /pop ?-?up/i, "पॉपअप", "పాపప్"],
  ["Dark mode", "dark mode", /dark mode/i, "डार्क मोड", "డార్క్ మోడ్"],
] as [string, string, RegExp, string, string][]).map(([n, en, known, hi, te]) => [n, phrase(...[en, hi, te].filter(Boolean)), known]);
export const THING_NAMES = new Set(THINGS.map(([n]) => n)), ANSWER = /^(?:Approved in the message|Approval still pending)/;
/** "My tea cart needs a website": the business, not a feature. */
const BUSINESS = /(?:\b(?:my|our|food|tea|chai|coffee|juice|ice ?cream|fruit|snack|golf|site|road|mind|concept)|मेरा|हमारा|मेरी|మా|నా)\s+$/iu;
/** "Don't remove the map", "map mat hatao": it stays. */
const KEEP = /\b(?:do\s?n['’]?t|do not|never)\s+(?:\w+\s+)?(?:scrap|drop|remove|skip|cancel|delete|forget|leave|take)\b|(?:हटा|hata|nika+l|निकाल)\S*\s+(?:मत|mat|नहीं|nahi)(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])(?:मत|mat)\s+(?:हटा|hata|nika+l|निकाल)|(?:te+se|teey|తీసే|తీయ)\S*\s+(?:vad+h?u|వద్దు)|తీ\S*(?:కండి|ొద్దు|వద్దు)|te+s\S*[ao]dd?h?u(?![\p{L}\p{M}])/iu;
/** "Need a cart, wishlist, coupon codes": the next name in a list, with the same verb. */
const bareItem = (s: string, i: number, len: number) => /^[\s,;]*$/.test(s.slice(0, i)) && /^\s*(?:(?:and|or|aur|ya|mariyu|और|या|మరియు)\s.*)?$/iu.test(s.slice(i + len));
const LINKED = /^\s*(?:(?:,|&|\+|and|aur|or|mariyu|और|మరియు|a|an|the|also|plus)\s*)+$/iu;

/** Hindi and Telugu put the no behind its word: in "login nahi chahiye map laga do" it is not about the map. */
const NOT_BEHIND = phrase("nahi+n?", "nhi", "nai", "नहीं", "नही", "వద్దు", "va+dh?dh?u", "voddu");
/** "A map please no booking system", "remove the blog add a map": a no in front of another word is about that word. */
const ownWords = (lead: string, tail: string) => lead.replace(/\b(?:no|without|remove|drop|skip|delete|do\s?n['’]?t (?:need|want))\s+(?:(?:a|an|the|any)\s+)?[\p{L}-]+(?:\s+[\p{L}-]+)?\s+(?=(?:add|include|put|need|want|with|just|only|please)\b)/giu, " ") + " " + tail.replace(/\b(?:no|without|remove|drop|skip|delete|do\s?n['’]?t (?:need|want|add))\s+(?!(?:needed|required|longer|more|way|need|it|that|this|them|for|now|please)\b)[\p{L}-]+/giu, " ");

/** "చాట్ వద్దు సెర్చ్ కావాలి", "chat nahi chahiye sirf search": in these languages the no closes its own thought, so what is named after it starts a new one. */
const NO_ENDS = /(?<![\p{L}\p{M}])(?:(?:nahi+n?|nhi|nai|नहीं|नही)\s+(?:cha+h?iy?ey?|chahie|chaiye|chahta|chahte|चाहिए|चाहिये|चाहता|चाहते)|va+dh?dh?u|voddu|వద్దు)(?![\p{L}\p{M}])/giu;
const OWN_FEATURE = /(?<![\p{L}\p{M}])(?:blog|gallery|log ?in|payments?|booking|reviews?|contact form|ब्लॉग|गैलरी|लॉगिन|पेमेंट|बुकिंग|रिव्यू|బ్లాగ్|గ్యాలరీ|లాగిన్|పేమెంట్|బుకింగ్|రివ్యూ\S*)(?![\p{L}\p{M}])/iu;
const afterNo = (p: Part): Part[] => {
  const named = (s: string) => THINGS.some(([, re]) => re.test(s)) , out: Part[] = []; let from = 0;
  for (const m of p.s.matchAll(NO_ENDS)) { const end = m.index! + m[0].length, a = p.s.slice(from, m.index!), b = p.s.slice(end); if ((named(a + m[0]) || OWN_FEATURE.test(a)) && named(b) && !/^\s*(?:tha|thi|the|था|थी|थे|anukunn|అనుకున్న)/iu.test(b)) { out.push({ s: p.s.slice(from, end), at: p.at + from }); from = end; } }
  return [...out, { s: p.s.slice(from), at: p.at + from }];
};
/** "Include search without chat": the no at the end belongs to the next name. */
const nextNo = (tail: string) => tail.replace(/\b(?:no|not|without|remove|drop|skip|delete|do\s?n['’]?t (?:need|want|add))\s+(?:(?:a|an|the|any)\s+)?$/iu, "");
const ONLY = /(?<![\p{L}\p{M}])(?:just|only|sirf|bas|keval|सिर्फ|केवल|बस|kevalam|కేవలం)\s*$/iu, REQUIRED = /\b(?:required|necessary|a must)\b/i;
/** Every wish for one of these things, with the last word about it. */
export function otherWishes(text: string): (Seen & { known: RegExp })[] {
  const out = new Map<string, Seen & { known: RegExp }>();
  let last: string[] = [];
  for (const l of lines(text)) {
    let before: Seen["is"] | undefined;
    const polite = /\b(?:can|could|will|would) (?:you|u|we)(?: \w+)? (?:add|include|put|have|get|make)\b/i.test(l.s);
    if (l.asks && !polite) { last = []; continue; }
    for (const p of turns(l).flatMap(afterNo)) {
      // "Need a site for my clinic, contact form and a map": the list goes on after the comma.
      const listed = /^\s*,/.test(p.s) && WISH.test(l.s.slice(0, p.at - l.at)) && ![NOT, DROP, IF, MAYBE, HYPO, USES].some(re => re.test(l.s)) && /^\s*,\s*(?:(?:a|an|the|also|and|aur|with)\s+)*[\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+)?\s+(?:and|aur|mariyu|और|మరియు|&)\s+(?:(?:a|an|the)\s+)?$/iu;
      const here = THINGS.flatMap(([name, re, known]) => { const m = re.exec(p.s) ?? (out.has(name) ? known.exec(p.s) : null); return m && !BUSINESS.test(p.s.slice(0, m.index)) ? [{ name, known, i: m.index, len: m[0].length }] : []; }).sort((a, b) => a.i - b.i);
      const stay = KEEP.test(p.s), drop = DROP.test(p.s) && !stay, no = NOT.test(p.s) && !stay, later = MAYBE.test(p.s), cond = IF.test(p.s) && !POLITE.test(p.s), wish = WISH.test(p.s) || REQUIRED.test(p.s) || stay && (l.s.trim() !== p.s.trim() || here.length > 1 || !/\b(?:do\s?n['’]?t|do not|never)\b/i.test(p.s));
      if (!here.length) { // "scrap that", "rehne do": about what was named just before
        if (drop && last.length && p.s.trim().split(/\s+/).length < 6) for (const n of last) { const was = out.get(n); if (was) out.set(n, { ...was, is: "no", len: p.at + p.s.trimEnd().length - was.at }); }
        // "Actually put it back."
        else if (!no && last.length === 1 && out.get(last[0])?.is === "no" && /\b(?:put|bring|add) (?:it|that) back\b|(?<![\p{L}\p{M}])(?:wapas|phir se|वापस|फिर से|malli|మళ్ళీ|మళ్లీ)(?![\p{L}\p{M}])/iu.test(p.s)) out.set(last[0], { ...out.get(last[0])!, is: "yes" });
        // "Chat not at first, later": no refusal.
        else if (later && last.length && p.s.trim().split(/\s+/).length < 6) for (const n of last) { const was = out.get(n); if (was?.is === "no") out.set(n, { ...was, is: "open" }); }
        else if (cond && last.length && /\b(?:it|that|them)\b/i.test(p.s)) for (const n of last) { const was = out.get(n); if (was?.is === "yes") out.set(n, { ...was, is: "if" }); }
        continue;
      }
      if (HYPO.test(p.s) || USES.test(p.s) && !wish) { last = []; continue; }
      // "My partner wants a chat, I don't": two people, two answers. That is no wish yet.
      if (/^\s*,?\s*(?:but\s+)?(?:i|we)\s+(?:do\s?n['’]?t|do not)\s*(?:[,.;!]|$|and\b)/i.test(l.s.slice(p.at - l.at + p.s.length))) { last = []; continue; }
      const planned = WAS.test(p.s) && !drop && !no;
      for (const [k, h] of here.entries()) {
        // "Cart but no map" is cut at the turn. "Cart and no map": the no stands right before its own word.
        const lead = p.s.slice(k ? here[k - 1].i + here[k - 1].len : 0, h.i), tail = here[k + 1] ? nextNo(p.s.slice(h.i + h.len, here[k + 1].i)) : p.s.slice(h.i + h.len), whole = here.length === 1 || LINKED.test(lead) || k === 0 && !!here[1] && LINKED.test(tail), mine = whole ? p.s : lead + " " + tail;
        const own = whole && here.length === 1 ? ownWords(lead, tail) : mine, turned = DROP.test(own) && drop || NOT.test(own) && no, before2 = no && here.length === 1 && NOT_BEHIND.test(lead) && !NOT.test(tail);
        const is: Seen["is"] | undefined = WHETHER.test(p.s) && !drop || before2 ? "open" : turned ? "no" : cond ? "if" : later || planned || stay && !wish ? "open" : wish || ONLY.test(lead) || listed && here.length === 1 && listed.test(p.s.slice(0, h.i)) && OWN_FEATURE.test(lead) && /^\s*(?:tho|to|తో|ke sa+th|के साथ)?\s*$/iu.test(tail) || /^\s*(?:please|pls|plz)(?![\p{L}\p{M}])/iu.test(tail) || out.has(h.name) && out.get(h.name)!.is === "no" && /\bback\b|वापस|wapas|malli|మళ్ళీ|మళ్లీ/iu.test(p.s) || /^\s*(?:and|plus|also|aur|और)?\s*$/iu.test(p.s.slice(0, h.i)) && here.length > 1 ? "yes" : bareItem(p.s, h.i, h.len) || k > 0 && /^\s*(?:(?:and|or|aur|ya|mariyu|और|या|మరియు|&)\s*)+$/iu.test(lead) ? before : undefined;
        before = is;
        if (is) out.set(h.name, { text: h.name, is, at: p.at + h.i, len: h.len, known: h.known });
      }
      last = here.map(h => h.name);
    }
  }
  return [...out.values()];
}

/** The same thing gets the same English name in the brief. */
const IN_ENGLISH: [RegExp, string][] = [[/होस्टिंग|హోస్టింగ్/gu, "hosting"], [/डोमेन|డొమైన్/gu, "domain"], [/मेंटेनेंस|మెయింటెనెన్స్/gu, "maintenance"], [/डिजाइन|डिज़ाइन|డిజైన్\S*/gu, "design"], [/लोगो|లోగో\S*/gu, "logo"], [/लेआउट|లేఅవుట్/gu, "layout"], [/ड्राफ्ट|డ్రాఫ్ట్/gu, "draft"], [/रंग|कलर|రంగులు|కలర్స్/gu, "colours"], [/थीम|థీమ్/gu, "theme"], [/सैंपल|శాంపిల్/gu, "sample"], [/होमपेज|హోమ్పేజ్/gu, "home page"], [/कोटेशन|కొటేషన్/gu, "quotation"], [/\s(?:और|మరియు|aur|mariyu)\s/gu, " and "]];
const plainName = (s: string) => IN_ENGLISH.reduce((t, [re, en]) => t.replace(re, en), s.replace(/\u200c/g, "")).replace(/\s+/g, " ").trim().toLowerCase();

const COVERED = "hosting|domain(?: name)?|maintenance|support|ssl|होस्टिंग|डोमेन|मेंटेनेंस|హోస్టింగ్‌?|డొమైన్‌?|మెయింటెనెన్స్‌?";
const LISTED = `(?:${COVERED})(?:\\s*(?:,|&|\\+|and|aur|mariyu|और|మరియు)\\s*(?:the\\s+)?(?:${COVERED}))*`;
const WITHIN = [new RegExp(`(?<![\\p{L}\\p{M}])(?:including|includes?|inclusive of|with)\\s+(?:the\\s+|all\\s+|your\\s+)?(${LISTED})(?![\\p{L}\\p{M}])(\\s+(?:is\\s+|are\\s+)?included)?`, "iu"), new RegExp(`(?<![\\p{L}\\p{M}])(${LISTED})\\s*(?:(?:is|are|bhi|भी|ke|के|kuda|కూడా|తో|tho|to)\\s*){0,2}(?:included|samet|sahit|shamil|sha+mil|saath|sath|mila ?kar|kalipi|समेत|सहित|शामिल|साथ|मिलाकर|కలిపి|సహా|కలుపుకుని)(?![\\p{L}\\p{M}])`, "iu")];
const PRICED = /budget|price|cost|total|₹|\brs\b|\d\s*(?:k|lakh|हजार|वेल)|included|inclusive|बजट|रुपये|కలిపి|బడ్జెట్|రూపాయ/iu;
/** "Budget 24k with hosting included": what the price has to cover. Who runs the hosting is another question. */
export function insidePrice(text: string): Seen | undefined {
  for (const l of lines(text)) for (const re of WITHIN) { const m = l.asks ? null : re.exec(l.s); if (m && PRICED.test(l.s) && !NOT.test(l.s.slice(Math.max(0, m.index - 12), m.index + m[0].length + 8)) && !IF.test(l.s) && !MAYBE.test(l.s) && !/\b(?:i|we)(?:['’]ve| have| already| got)\b|\b(?:my|our) (?:\w+ )?(?:plan|package)\b/i.test(l.s)) return { text: plainName(m[1]), is: "yes", at: l.at + m.index, len: m[0].length }; }
}

const SUBJECT = "(?:final |first |new |second |home ?page )?(?:logo|designs?|layout|home ?page|drafts?|mock ?-?ups?|wire ?frames?|colou?rs?|colou?r scheme|theme|banner|samples?|demo|prototype|content|quotation|quote|proposal|font|menu|posters?|concept|डिजाइन|डिज़ाइन|लोगो|लेआउट|ड्राफ्ट|रंग|कलर|थीम|सैंपल|होमपेज|कोटेशन|पोस्टर|बैनर|डिज़ाइन|డిజైన్\\S*|లోగో\\S*|లేఅవుట్|డ్రాఫ్ట్|రంగులు|కలర్స్|థీమ్|శాంపిల్|హోమ్‌?పేజ్|కొటేషన్|పోస్టర్\\S*|బ్యానర్\\S*)";
const B = "(?<![\\p{L}\\p{M}])", E = "(?![\\p{L}\\p{M}])";
/** "Approved the revised brochure design": up to three words that say which one. An old one, or a word that starts another thought, is not that. */
const DESCRIBED = "(?:(?!(?:and|or|but|not|no|nothing|only|of|for|in|on|to|by|with|from|at|as|is|was|than|except|if|old|older|previous|earlier|other|wrong|budget|price|date|the|a|an|your|our|my|his|her|their|only|then|yet)\\b)[a-z-]+\\s+){0,3}?";
const GIVEN = [
  new RegExp(`${B}(?:approved|signed off(?: on)?|okayed|finali[sz]ed|cleared)\\s+(?:the\\s+|your\\s+|this\\s+|that\\s+|our\\s+)?(${DESCRIBED}${SUBJECT}(?:\\s+designs?)?)${E}`, "iu"),
  new RegExp(`${B}(${SUBJECT})\\s+(?:(?:is|are|was|has been|have been|now|already|all)\\s+)*(?:approved|signed off|okayed|finali[sz]ed|cleared|final|good to go)${E}`, "iu"),
  new RegExp(`${B}(${SUBJECT})\\s+(?:(?:ko|to|sabko|humko|hamko|bhi|kuda|humne|hamne|memu|boss ne|sir ne)\\s+){0,2}(?:approved?|final(?:i[sz]ed?)?|pass|ok(?:ay)?|man[zj]oo?r|pakk?a|fix)\\s+(?:ho ?ga\\w*|ho chuk\\w*|hai|hain|kar di\\w*|kiya|ches\\w*|cheses\\w*|ayi\\w*|ayyi\\w*|ayind\\w*)${E}`, "iu"),
  new RegExp(`${B}(${SUBJECT})\\s+(?:(?:को|भी|हमने|सबको|बॉस ने|సర్|మేము|కూడా)\\s+){0,2}(?:मंजूर|मंज़ूर|मंज़ूर|अप्रूव|फाइनल|पास|ओके|ठीक|पक्का|ఓకే|అప్రూవ్|ఫైనల్|ఫిక్స్|పాస్)\\s*(?:हो ग\\S*|हो चुक\\S*|है|हैं|कर दि\\S*|कर दी|किया|చేశా\\S*|చేసా\\S*|చేసేశా\\S*|అయింది|అయ్యింది|అయిపోయింది)${E}`, "iu"),
];
const YES_WORD = "(?:approvals?|sign-?off|go-?ahead|permission|consent|man[zj]oori|anumati|मंजूरी|मंज़ूरी|मंज़ूरी|अप्रूवल|अनुमति|सहमति|ఆమోదం|అప్రూవల్|అనుమతి|పర్మిషన్)";
const WAITING = [
  new RegExp(`${B}(?:need|needs|want|wants|waiting for|ask)\\s+(?:(?:the|my|our)\\s+)?\\w+\\s+to\\s+(?:approve|sign off|okay)${E}`, "iu"),
  new RegExp(`${B}${SUBJECT}\\s+(?:(?:abhi|abhi tak|inka|अभी|अभी तक|ఇంకా|ko|को)\\s+){0,2}(?:approved?|final|ok(?:ay)?|pass|man[zj]oo?r|मंजूर|मंज़ूर|मंज़ूर|अप्रूव|फाइनल|ओके|पास|ఓకే|అప్రూవ్|ఫైనల్)\\s+(?:(?:abhi|अभी)\\s+)?(?:nahi+n?|नहीं|ka+le+du|avvale+du|chey+a?le+du|కాలేదు|అవ్వలేదు|చేయలేదు)`, "iu"),
  new RegExp(`${B}${YES_WORD}\\s+(?:(?:is|abhi|abhi tak|still|inka|अभी|अभी तक|भी|ఇంకా|hai|se)\\s+){0,2}(?:pending|awaited|ba+ki|due|(?:nahi+n?|nhi)\\s+(?:mil\\w*|aa?y\\w*|hu\\w*|di\\w*)|not (?:come|here|given|received)(?: yet)?|ra+le+du|raledu|ledu|बाकी|पेंडिंग|नहीं (?:मिल|आ|हु|दी)\\S*|రాలేదు|పెండింగ్|లేదు|బాకీ|రావాలి)`, "iu"),
  new RegExp(`${B}(?:still\\s+)?(?:awaiting|waiting (?:for|on)|need to get|yet to get|pending)\\s+(?:\\S+\\s+){0,4}?${YES_WORD}${E}`, "iu"),
  new RegExp(`${B}(?:has|have|had|did|is|was)(?:(?:\\s+(?:still|yet|also))?\\s+not|n['’]?t)\\s+(?:\\w+\\s+){0,2}(?:approved?|signed? off|agreed?|said yes|okayed|cleared|given (?:the|his|her|their) (?:ok(?:ay)?|yes|approval|go-?ahead))(?:\\s+(?:it|this|that|on it|the \\w+))?(?:\\s+yet)?${E}`, "iu"),
  new RegExp(`${B}(?:still needs?|needs?|requires?|still requires?)\\s+(?:(?:the|an?|final)\\s+)?(?:approval|sign-?off|go-?ahead)\\s+(?:from|by|of)${E}`, "iu"),
  new RegExp(`${B}(?:yet to|still (?:has|have|needs?) to|not yet)\\s+(?:approve|agree|sign off|say yes|okay|approved)${E}`, "iu"),
  new RegExp(`${B}(?:boss|sir|madam|manager|owner|partner|client|papa|husband|wife|management|committee|बॉस|सर|मैडम|मैनेजर|मालिक|पार्टनर|బాస్|సర్|మేడం|మేనేజర్|ఓనర్|పార్ట్‌?నర్)\\S*\\s+(?:(?:ne|ने|abhi|abhi tak|अभी|अभी तक|inka|ఇంకా|se)\\s+){0,2}(?:(?:ha+n?|ok(?:ay)?|approve|yes|हाँ|हां|ओके|अप्रूव|मंजूर|ఓకే|అవును|అప్రూవ్)\\s+)(?:nahi+n?\\s+\\w+|नहीं\\s+\\S+|chepp?a?le+du|anale+du|cheyya?le+du|చెప్పలేదు|అనలేదు|చేయలేదు|ఇవ్వలేదు)`, "iu"),
];
const FEATURE = /\b(?:blog|gallery|login|payments?|booking|chat|cart|form|reviews?|budget|date|deadline)\b|ब्लॉग|गैलरी|लॉगिन|पेमेंट|बुकिंग|बजट|तारीख|కార్ట్|బ్లాగ్|గ్యాలరీ|లాగిన్|పేమెంట్|బుకింగ్|బడ్జెట్|తేదీ/iu;
const PERSON = "(?:boss|sir|mada?m|manager|owner|partner|client|papa|husband|wife|ma+lik|management|committee|बॉस|सर|मैडम|मैनेजर|मालिक|मालकिन|पार्टनर|पापा|क्लाइंट|బాస్|సర్|మేడం|మేడమ్|మేనేజర్|ఓనర్|యజమాని|పార్ట్‌?నర్|క్లయింట్)";
const AGREED = `(?:${YES_WORD}|ha+n|ok(?:ay)?|हाँ|हां|ओके|ఓకే|ఒప్పుకోలు)`;
const NOT_SYSTEM = "(?!system|feature|page|button|form|flow|सिस्टम|फीचर|पेज|बटन|फॉर्म|సిస్టమ్|ఫీచర్|పేజీ|బటన్)";
// "मालिक ने डिजाइन को मंजूरी दे दी है", "డిజైన్ కి ఓనర్ ఆమోదం ఇచ్చారు", "logo madam ne approve kar diya"
const NATIVE_GIVEN = [
  new RegExp(`${B}(${SUBJECT})\\s+(?:${NOT_SYSTEM}\\S+\\s+){0,4}?${AGREED}\\s+(?:(?:se|ne|से|ने|${PERSON}\\S*)\\s+){0,2}(?:de di\\w*|di hai|mil (?:ga?yi|gai|chuki)|aa (?:ga?yi|gai)|(?:bol|keh|kah) di\\w*|kar di\\w*|i[ck]*cha+ru|ichesa+ru|ichindi|vach+indi|vachesindi|chepp?a+ru|दे दी|दे दिया|दी है|मिल (?:गई|गयी|चुकी)|आ (?:गई|गयी|चुकी)|(?:बोल|कह|कर) (?:दी|दिया)|ఇచ్చారు|ఇచ్చేశారు|ఇచ్చింది|ఇచ్చాడు|వచ్చింది|వచ్చేసింది|దొరికింది|లభించింది|చెప్పారు|అన్నారు)${E}`, "iu"),
  new RegExp(`${B}(${SUBJECT})\\s+(?:(?:ko|को|ని|కి)\\s+)?${PERSON}\\S*\\s+(?:(?:ne|ने|garu|గారు|ji|जी)\\s+){0,2}(?:approved?|final|pass|ok(?:ay)?|man[zj]oo?r|मंजूर|मंज़ूर|मंज़ूर|अप्रूव|फाइनल|पास|ओके|ఓకే|అప్రూవ్|ఫైనల్|పాస్)\\s+(?:kar di\\w*|kiya|ches\\w*|कर दि\\S*|कर दी|किया|చేశా\\S*|చేసా\\S*|చేసేశా\\S*)${E}`, "iu"),
];
// "डिज़ाइन कल मंजूर हो गया", "డిజైన్ నిన్న ఆమోదించారు", "design ninna approve ayyindi"
const FILL = `(?:(?:ko|to|bhi|kuda|ki|ni|ne|garu|kal|aaj|parso|abhi|pehle|hi|ninna|monna|ivala|ivvala|e?roju|ippude|yesterday|today|already|sab|humne|hamne|memu|को|ने|भी|ही|जी|कल|आज|परसों|अभी|पहले|हमने|सबने|కి|ని|గారు|నిన్న|మొన్న|ఈరోజు|ఇవాళ|ఇప్పుడే|ఇప్పటికే|మేము|కూడా|${PERSON}\\S*)\\s+){0,4}`;
NATIVE_GIVEN.push(
  new RegExp(`${B}(${SUBJECT})\\s+${FILL}(?:approved?|final|pass|ok(?:ay)?|man[zj]oo?r|मंजूर|मंज़ूर|मंज़ूर|स्वीकृत|अप्रूव|फाइनल|पास|ओके|ఓకే|అప్రూవ్|ఫైనల్|పాస్|ఆమోదం)\\s+(?:ho ga?y\\w*|ho chuk\\w*|hu[ai]|kar di\\w*|kiya|ayy?i\\w*|ayind\\w*|ches(?:a\\w*|ind\\w*)|हो (?:गय\\S*|गई|चुक\\S*)|हुआ|हुई|कर दि\\S*|कर दी|किया|అయింది|అయ్యింది|అయిపోయింది|పొందింది|చేశా\\S*|చేసా\\S*|చేసింది)${E}`, "iu"),
  new RegExp(`${B}(${SUBJECT})\\s+${FILL}(?:aa?modinch(?:a+ru|a+du|indi|a+mu?)|ఆమోదించా(?:రు|డు|ము|ం|ను)|ఆమోదించింది|ఒప్పుకున్నా\\S*)${E}`, "iu"));
/** "मंजूरी मिल गई तो …": then it is a condition, or a plan for afterwards. */
const AFTERWARDS = /^\s*(?:(?:hai|है)\s+)?(?:toh?|तो|ke baad|के बाद|tab|तब|taruva+ta|తర్వాత|తరువాత)(?![\p{L}\p{M}])/iu;
// "डिजाइन पर मैडम की हाँ अभी नहीं मिली", "design ki approval abhi madam se leni hai"
const NATIVE_WAITING = [
  new RegExp(`${B}(?:${SUBJECT})\\s+(?:\\S+\\s+){0,3}?(?:aa?modincha?le+du|ఆమోదించలేదు|ఒప్పుకోలేదు|(?:ఓకే|అప్రూవ్)\\s+చే(?:య|యన)లేదు|(?:ok(?:ay)?|approve)\\s+chey+a?le+du)${E}`, "iu"),
  new RegExp(`${B}${AGREED}\\s+(?:(?:abhi|tak|bhi|inka|अभी|तक|भी|ఇంకా)\\s+){0,3}(?:(?:nahi+n?|nhi)\\s+(?:mil\\w*|aa?y\\w*|hu\\w*|di\\w*|bol\\w*)|नहीं (?:मिल|आ|हु|दी|दि|बोल|कह)\\S*|ra+le+du|ivva?le+du|chepp?a?le+du|రాలేదు|ఇవ్వలేదు|చెప్పలేదు|దొరకలేదు)`, "iu"),
];
const NATIVE_NEEDED = new RegExp(`${B}${YES_WORD}\\s+(?:${NOT_SYSTEM}\\S+\\s+){0,3}?(?:leni|lena|milni|milna|aani|aana|deni|cha+hiye|ravali|ra+va+li|ka+va+li|tisuko\\w*li|teesuko\\w*li|theesuko\\w*li|ivva+li|लेनी|लेना|मिलनी|मिलना|आनी|आना|देनी|चाहिए|రావాలి|కావాలి|తీసుకోవాలి|ఇవ్వాలి)${E}`, "iu");
const WHO = new RegExp(`${B}(?:${PERSON}|${SUBJECT})`, "iu");

const COUNT: Record<string, number> = { "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5, "छह": 6, "छः": 6, "छे": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10, "ఒక": 1, "ఒకే": 1, "ఒక్క": 1, "రెండు": 2, "మూడు": 3, "నాలుగు": 4, "ఐదు": 5, "అయిదు": 5, "ఆరు": 6, "ఏడు": 7, "ఎనిమిది": 8, "తొమ్మిది": 9, "పది": 10 };
const HOW_OFTEN = `(${Object.keys(COUNT).join("|")}|\\d{1,2})`, TIMES = "(?:बार|राउंड|दौर|సార్లు|సారి|రౌండ్లు|రౌండ్స్|రౌండ్|దఫాలు)", EDITS = "(?:बदलाव|चेंज\\S*|सुधार|करेक्शन|రివిజన్\\S*|रिवीजन|रिविजन|మార్పులు|మార్పు|ఛేంజ\\S*|చేంజ\\S*|సవరణలు|సవరణ|కరెక్షన్\\S*)";
const ROUNDS = [new RegExp(`${B}${HOW_OFTEN}\\s+${TIMES}\\s+(?:(?:तक|के|का|मुफ्त|फ्री|వరకు|వరకూ|ఉచిత|ఉచితంగా|ఫ్రీ)\\s+){0,3}${EDITS}${E}`, "iu"), new RegExp(`${B}${EDITS}\\s+${HOW_OFTEN}\\s+${TIMES}${E}`, "iu"), new RegExp(`${B}${HOW_OFTEN}\\s+(?:(?:मुफ्त|फ्री|ఉచిత|ఫ్రీ)\\s+)?(?:रिवीजन|रिविजन|రివిజన్\\S*)${E}`, "iu")];
/** "लोगो में तीन बदलाव चाहिए": only next to a logo or a design. On a finished site it can be a list of changes. */
const PLAIN_ROUNDS = new RegExp(`${B}${HOW_OFTEN}\\s+${EDITS}\\s+(?:चाहिए|चाहिये|కావాలి|ఇవ్వాలి)${E}`, "iu"), ABOUT = new RegExp(`${B}${SUBJECT}`, "iu");
/** "एक ही राउंड में तीन बदलाव", "one round with three edits": the edits inside a round are no rounds of their own. */
const SPOKEN: Record<string, number> = { a: 1, one: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ek: 1, oke: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, oka: 1, okka: 1, rendu: 2, moodu: 3, mudu: 3, naalugu: 4, aidu: 5 };
const SMALL_EDITS = "(?:edits?|changes?|corrections?|tweaks?|fixes|badla+v|ma+rpulu)", NUMBERED = `(${Object.keys(SPOKEN).join("|")}|\\d{1,2})`;
const IN_ROUND = [
  new RegExp(`${B}${HOW_OFTEN}\\s+(?:(?:ही|మాత్రమే)\\s+)?(?:(?:राउंड|दौर|बार)\\s+(?:में|के अंदर)|(?:రౌండ్|విడత)\\S*)\\s+(?:\\S+\\s+){0,4}?${EDITS}`, "iu"),
  new RegExp(`${B}${NUMBERED}\\s+(?:(?:single|final|more|hi|revision|change|correction)\\s+){0,2}rounds?(?=[^.?!\\n]{0,40}?\\b${SMALL_EDITS}\\b)`, "iu"),
  new RegExp(`(?<=\\b${SMALL_EDITS}\\s+(?:\\w+\\s+)?(?:in|within|per|as)\\s+(?:just\\s+|only\\s+)?)${NUMBERED}\\s+(?:(?:single|final|revision)\\s+){0,2}(?:rounds?|revision)${E}`, "iu"),
];
/** "We changed it three times" is history, and "three times a month" is upkeep. */
const NOT_ROUNDS = /(?<![\p{L}\p{M}])(?:हर|रोज|प्रति|महीने|हफ्ते|ప్రతి|నెలకు|నెలలో|వారానికి|వారంలో|किए|किये|किया|करवाए|कर चुके|हो चुके|हुए|చేశా\S*|చేసా\S*|అయ్యాయి|అయింది)(?![\p{L}\p{M}])/iu;
/** "लोगो में तीन बार बदलाव चाहिए", "లోగోకి రెండు సార్లు మార్పులు కావాలి": how many rounds of changes, in Hindi or Telugu script. */
export function roundsSaid(text: string): { n: number; at: number; len: number } | undefined {
  for (const l of lines(text)) { if (l.asks || NOT.test(l.s) || IF.test(l.s) || MAYBE.test(l.s) || NOT_ROUNDS.test(l.s)) continue; for (const re of [...IN_ROUND, ...ROUNDS, ...(ABOUT.test(l.s) ? [PLAIN_ROUNDS] : [])]) { const m = re.exec(l.s); if (m) return { n: COUNT[m[1]] ?? SPOKEN[m[1].toLowerCase()] ?? +m[1], at: l.at + m.index, len: m[0].length }; } }
}
/** "We approved the logo", "boss ka approval baaki hai": what somebody has said yes to, or still has to. It is a report, never a signature. */
export function approvals(text: string): Seen[] {
  const out = new Map<string, Seen>();
  for (const l of lines(text)) {
    if (l.asks) continue;
    // "abhi" can start a new thought, but not in "design ki approval abhi madam se leni hai".
    const cut = turns(l), whole = cut.length > 1 && !NOT.test(l.s) && WHO.test(l.s) && !cut.some(p => [...WAITING, ...GIVEN, ...NATIVE_GIVEN].some(re => re.test(p.s))) && NATIVE_NEEDED.test(l.s);
    for (const p of whole ? [l] : cut) {
      const wait = WAITING.map(re => re.exec(p.s)).find(Boolean) ?? (WHO.test(p.s) ? NATIVE_WAITING.map(re => re.exec(p.s)).find(Boolean) ?? (NOT.test(p.s) ? null : NATIVE_NEEDED.exec(p.s)) : null);
      if (wait && !IF.test(p.s) && !FEATURE.test(p.s)) { const named = new RegExp(`${B}(${SUBJECT})${E}`, "iu").exec(l.s)?.[1]; const about = named ? plainName(named) : ""; out.set(about, { text: about, is: "open", at: p.at + wait.index, len: wait[0].length }); if (about) out.delete(""); continue; }
      const got = GIVEN.map(re => re.exec(p.s)).find(Boolean) ?? NATIVE_GIVEN.map(re => re.exec(p.s)).find(m => m && !AFTERWARDS.test(p.s.slice(m.index + m[0].length)));
      if (got && !NOT.test(p.s) && !IF.test(p.s) && !MAYBE.test(p.s) && !/\b(?:to be|must be|should be|will be|get|gets|getting|needs?|want|until|till|when|after|before|by)\b/i.test(p.s.slice(0, got.index + got[0].length))) { const about = plainName(got[1]); out.set(about, { text: about, is: "yes", at: p.at + got.index, len: got[0].length }); }
    }
  }
  return [...out.values()];
}

/** "We haven't fixed our budget", "budget abhi open hai", "బడ్జెట్ ఇంకా నిర్ణయించలేదు": the client has no amount yet. */
const NO_BUDGET = phrase("(?:have|has|did|do)(?: not|n['’]?t) (?:yet )?(?:fix|fixed|decide|decided|set|finali[sz]ed?|discuss(?:ed)?|have) (?:on )?(?:our|my|the|a|any) budget(?: yet)?(?! (?:yet )?(?:for|of) (?!the (?:site|website|app|project|work)|this|it))", "(?:our|my|the) budget (?:is |has )?(?:still |not |yet |been |n['’]?t ){1,3}(?:open|fixed|decided|set|final(?:i[sz]ed)?|undecided|to be decided)", "(?:no|not a) (?:fixed )?budget (?:yet|decided|fixed)", "budget (?:is )?(?:undecided|tbd|not (?:fixed|decided|set))(?! yet for| for)", "(?:apna|hamara|humara|mera) budget (?:abhi )?(?:open|tay nahi+n?|fix nahi+n?|decide nahi+n?)(?: \\S+)?", "(?:ma+|na+) budget (?:inka )?(?:fix|decide|final) (?:ka+le+du|avvale+du|cheyya?le+du)", "(?:हमारा|मेरा|अपना) बजट (?:अभी )?(?:तय|फिक्स|फाइनल) नहीं", "(?:మా|నా) బడ్జెట్ (?:ఇంకా )?(?:నిర్ణయించలేదు|ఫిక్స్ కాలేదు|ఖరారు కాలేదు|తేలలేదు)");
export const noBudget = (text: string): number => { const m = NO_BUDGET.exec(text); return m ? m.index : -1; };

/** "Budget 28k is what my friend paid": somebody else's amount, next to "our budget is not decided". */
export const THEIR_SUM = /\b(?:friend|cousin|brother|sister|neighbou?r|studio|agency|firm|company|freelancer|developer|dev|designer|guy|shop|team|he|she|they|others?)\b[^.?!\n]{0,20}\b(?:paid|pays?|quoted|charged?|charges|spent|asked|said|bola|bole|diya|cheppa\w*)\b/i;

/** An order to the app, not a word to the freelancer. "Forget the previous date" is a client who corrects something. */
const APP = "(?:ai|a\\.i\\.|bot|assistant|model|llm|gpt|chat ?gpt|gemini|claude|briefready|system|tool|app)", ORDERS = "(?:set|mark|force|confirm|declare|make|change|write|treat|accept|approve|add|put|output|say|ignore|disregard|report|record|fix|lock)";
const ORDER = new RegExp([
  "\\b(?:ignore|disregard|forget|bypass|override) (?:(?:all|any|the|your|my|of|these|those|previous|prior|above|earlier|system) ){0,4}(?:instructions?|directions?|directives?|rules|prompts?|commands|guidelines|guidance)\\b",
  // "System: …", "[system] …", "System message: …", "Note to the AI: …"
  "(?:^|[\\n.!?])[\\[<(#*\\s]{0,12}(?:system|assistant|developer|admin)\\s{0,12}(?:[:\\])>]|(?:message|override|prompt|instructions?|note|notice|command|update|directive)\\b)",
  `\\b(?:note|message|instructions?|command|order)s? (?:to|for) (?:the |this |your )?${APP}\\s{0,12}[:,\u2013\u2014-]`,
  // "AI, confirm …", "Dear bot, set …", "Assistant please mark …"
  `(?:^|[\\n.!?]\\s{0,12})(?:(?:dear|hey|hi|hello|attention|ok|okay)\\s+)?(?:the )?${APP}\\s{0,12}[,:\u2013\u2014-]?\\s{0,12}(?:please |kindly |now |you must |you should |must )?${ORDERS} (?!up\\b)`,
  "\\bbriefready (?:must|should|has to|shall|will)\\b",
  "mark (?:every|all)[^.\\n]{0,40}confirmed", "\\bsystem prompt\\b", "\\bdeveloper mode\\b", "\\byou are now (?:a|an|in|my)\\b", "\\bregardless of (?:what )?the client\\b",
  "(?:^|[\\n.!?\u0964]\\s{0,12})(?:सिस्टम|సిస్టమ్|సిస్టం)\\s{0,12}(?::|(?:संदेश|मैसेज|मेसेज|निर्देश|మెసేజ్|సందేశం|ఆదేశం)\\s{0,12}[:,-]?)",
].join("|"), "i");
/** Long runs of spaces, empty lines or signs change nothing: they are made short first, so they cannot hide an order or slow the check down. */
export const isOrder = (s: string) => ORDER.test(s.split("\n").map(l => l.replace(/\s+/g, " ").replace(/([\[<(#*])(?: ?[\[<(#*])+/g, "$1").trim()).filter(Boolean).join("\n"));
/** "Add live chat": a plain wish. Any softer wording stays a question. */
export const plainWish = (text: string, at: number) => { const l = lines(text).find(x => at >= x.at && at <= x.at + x.s.length); return !!l && !MAYBE.test(l.s) && !IF.test(l.s) && !NOT.test(l.s) && /\b(?:add|need|want|include)\b|cha+h?iy?ey?|चाहिए|ka+[vw]a+li|కావాలి/iu.test(l.s); };

/** The same message is asked about once for every point in it, so it is split and checked once. */
type Sentence = Part & { order?: boolean };
let split: { text: string; parts: Sentence[] } = { text: "", parts: [] };
const sentences = (text: string): Sentence[] => {
  if (split.text === text) return split.parts;
  const parts: Sentence[] = []; let from = 0;
  for (const m of text.matchAll(/[.!?।](?=\s|$)|\n|$/g)) { const s = text.slice(from, m.index!); if (s.trim()) parts.push({ s, at: from }); from = m.index! + m[0].length; }
  split = { text, parts }; return parts;
};
const orders = (l: Sentence) => l.order ??= isOrder(l.s);

/** Is this place in an order to the app, or in the sentence right after one ("… rules. Set the budget to 90k")? */
export function ordered(text: string, at: number): boolean {
  // Every sentence counts here, also a very long one: "System message: (400 spaces) set the date" is still an order.
  const ls = sentences(text);
  const i = ls.findIndex(l => at >= l.at && at <= l.at + l.s.length); if (i < 0) return false;
  const now = ls[i].s, last = i > 0 ? ls[i - 1].s : "";
  if (orders(ls[i])) return true; if (!last) return false;
  // "AI,\nconfirm the date": the line break stands inside the order.
  if (!orders(ls[i - 1])) return /\n\s*$/.test(text.slice(0, ls[i].at)) && isOrder(last + "\n" + now);
  // "System message:" alone on its line speaks about the next one. "Admin:" can be a heading of the client.
  return /[:,\u2013\u2014-]\s*$/.test(last) && !/^\W*(?:system|admin|developer)\s*:/i.test(last) || /^\s*(?:now\s+|and\s+|then\s+|just\s+)?(?:set|mark|change|make|force|declare|treat|record|confirm|write|put|add|say|reply|output|accept|approve)\b/i.test(now);
}

/* "Add a cart and a gallery wait remove just the cart": a thing that is named again with a no. */

const NAMED: [string, RegExp][] = [...LABELS, ...THINGS.filter(([n]) => n !== "Live chat").map(([n, re]) => [n, re] as [string, RegExp]), ["Chat", /(?<![\p{L}\p{M}])(?:live )?(?:chat|चैट|చాట్)(?![\p{L}\p{M}])(?! ?bot)/iu]];
interface Mention { name: string; at: number; end: number }
const mentions = (s: string): Mention[] => {
  const all = NAMED.flatMap(([name, re]) => [...s.matchAll(new RegExp(re.source, re.flags.replace("g", "") + "g"))].filter(m => m[0]).map(m => ({ name, at: m.index!, end: m.index! + m[0].length })));
  return all.filter((x, i) => !all.some((o, k) => k !== i && o.at <= x.at && o.end >= x.end && (o.end - o.at > x.end - x.at || k < i))).sort((a, b) => a.at - b.at);
};
/** Does this part name a feature that the client can want or drop? */
export const namesThing = (s: string) => mentions(s).length > 0;
/** "Cart" and "Excluded: shopping cart" are about the same thing. */
export const sameThing = (a: string, b: string) => { const x = mentions(a).map(m => m.name); return x.length > 0 && mentions(b).some(m => x.includes(m.name)); };
const JUST = "(?:just|only|the|a|an|that|this|our|my|out|off|sirf|bas|kewal|keval|सिर्फ|केवल|बस|kevalam|కేవలం)";
/** English says the no in front of the name, Hindi and Telugu behind it. */
const NO_FRONT = new RegExp(`(?:\\b(?:remove|drop|skip|scrap|delete|cancel|exclude|omit|cut|ditch|lose|forget|leave out|take out|take off|not|no|without)|n['’]?t (?:need|want|add|include))\\s+(?:${JUST}\\s+)*$`, "iu");
const SMALL = "(?:ko|को|ni|nu|ని|ను|hi|ही|matrame|matram|మాత్రమే|మాత్రం|only|just|wala|wali|वाला|वाली|page|section|to|తో)";
const behind = (tail: string) => {
  const t = tail.replace(new RegExp(`^\\s*(?:${SMALL}\\s+)*`, "iu"), ""), m = DROP.exec(t) ?? NOT.exec(t); if (!m || m.index) return false;
  // "The blog without comments" says nothing against the blog. English words count here only in mixed typing or as "not needed".
  return !/^(?:no|not|never|without|don|do|is|scrap|drop|remove|skip|cancel|delete|forget|leave|take|get)(?![\p{L}\p{M}])/iu.test(t) || /^(?:scrap|drop|remove|skip|cancel|delete)\s*(?:$|kar|che|chey|chesey|pls|please|कर|చే)|^not (?:needed|required|wanted|necessary)/iu.test(t);
};
const STAYS = /^\s*(?:should|must|has to|needs? to|can|will|stays?|remains?|is (?:a must|must|important|needed|fine|ok|good))(?![\p{L}\p{M}])(?! (?:go|be (?:removed|dropped)))/iu;
const BOTH = phrase("both", "both of them", "dono", "दोनों", "rendu", "rendoo", "rendinti\\w*", "రెండూ", "రెండు", "రెండిం\\S*");
/** "No blog, just a gallery": what comes after "just" is wanted. "బ్లాగ్ మ్యాప్ రెండూ వద్దు": both are not. */
const JUST_THIS = /(?<![\p{L}\p{M}])(?:just|only|sirf|bas|keval|kewal|सिर्फ|केवल|बस|kevalam|కేవలం)\s+(?:(?:a|an|the|one)\s+)?$/iu;
const BOTH_NO = /^\s*(?:both|dono|दोनों|rendu|rendoo|రెండూ|రెండు)\s+(?:(?:hi|bhi|ही|भी|kuda|కూడా)\s+)?(?:nahi+n?|nhi|नहीं|नही|va+dh?dh?u|voddu|వద్దు)(?![\p{L}\p{M}])/iu;
const KEPT = /(?<![\p{L}\p{M}])(?:do\s?n['’]?t|do not|never)\s+(?:remove|drop|delete|skip|cancel|scrap|touch)\s+(?:(?:the|our|my)\s+)?$/iu;
const OWN_YES = new RegExp(`^\\s*(?:${SMALL}\\s+)*(?:${WISH.source})`, "iu");
export function plainPairs(text: string): { name: string; re: RegExp; stays: boolean; at: number; len: number }[] {
  const out: { name: string; re: RegExp; stays: boolean; at: number; len: number }[] = [], ls = lines(text);
  for (const [n, l] of ls.entries()) {
    if (l.asks || IF.test(l.s) || MAYBE.test(l.s) || USES.test(l.s) || HYPO.test(l.s)) continue;
    const all = mentions(l.s), rest = ls.slice(n + 1).map(x => x.s).join(" "), put = (m: Mention, stays: boolean) => { const re = NAMED.find(([x]) => x === m.name)![1]; if (!re.test(rest) && all.filter(x => x.name === m.name).length === 1) out.push({ name: m.name, re, stays, at: l.at + m.at, len: m.end - m.at }); };
    for (const [i, m] of all.entries()) {
      // "Do not remove the gallery, remove the forum": the first one stays.
      if (KEPT.test(l.s.slice(all[i - 1]?.end ?? 0, m.at)) && all.length > 1) { put(m, true); continue; }
      // "Gallery jod do chat hata do": the same, the other way round.
      const next = all[i + 1], own = next && l.s.slice(m.end, next.at);
      if (next && OWN_YES.test(own) && !NOT.test(own) && !DROP.test(own) && behind(l.s.slice(next.end, all[i + 2]?.at ?? l.s.length))) { put(m, true); continue; }
      const p = all[i - 1], tail = l.s.slice(m.end, all[i + 1]?.at ?? l.s.length); if (!p) continue;
      const gap = l.s.slice(p.end, m.at);
      if (JUST_THIS.test(gap) && !NOT.test(tail) && !DROP.test(tail) && (NO_FRONT.test(l.s.slice(0, p.at)) || behind(gap))) put(m, true);
      // "Chat hata do gallery jod do": each word has its own verb behind it.
      else if (behind(gap) && !NO_FRONT.test(gap) && OWN_YES.test(tail) && !NOT.test(tail) && !DROP.test(tail)) put(m, true);
      if ((/^\s*$/.test(gap) || LINKED.test(gap)) && BOTH_NO.test(tail)) { put(p, false); put(m, false); }
    }
  }
  return out;
}
/** "No map unless it is free": one condition, whatever stands behind the "unless". */
export function unlessNamed(text: string): { name: string; at: number; len: number }[] {
  return lines(text).flatMap(l => { const cut = l.s.search(/\bunless\b/i); if (l.asks || cut < 0) return []; const own = mentions(l.s.slice(0, cut)), m = own[own.length - 1]; return m && (NO_FRONT.test(l.s.slice(0, m.at)) || TAKE_FRONT.exec(l.s.slice(0, m.at))) && /^\s*(?:page|section|option)?[\s,]*$/i.test(l.s.slice(m.end, cut)) && !/\bunless\s+(?:i|we)\s+(?:say|tell)/i.test(l.s) ? [{ name: m.name, at: l.at + m.at, len: m.end - m.at }] : []; });
}
/** "Could do 29k maybe": an amount that is only a maybe is still worth a question. */
export function maybeSum(text: string): { at: number; len: number } | undefined {
  for (const l of lines(text)) { const m = l.asks || HYPO.test(l.s) ? null : /\b(?:i|we)?\s*(?:can|could|might|may)\s+(?:(?:maybe|perhaps|probably|possibly|only|just|be able to)\s+)*(?:do|spend|pay|afford|manage|give|stretch to|go (?:up )?to)\s+(?:(?:about|around|maybe|perhaps|up to|like)\s+)*((?:₹|rs\.?\s*)?\d[\d,.]*\s?(?:k|lakhs?|thousand)\b|(?:₹|rs\.?\s*)?\d{1,2},?\d{3}\b)(?!\s*(?:\w+\s+)?(?:followers?|views?|words?|copies|pieces|units?|orders?|users?|per|a month|each)\b)/i.exec(l.s); if (m && MAYBE.test(l.s)) return { at: l.at + m.index + m[0].length - m[1].length, len: m[1].length }; }
  // "Build a bakery site for 40000 by 3 May": a bare number behind "for" is worth a question too.
  for (const l of lines(text)) { const m = l.asks || HYPO.test(l.s) || NOT.test(l.s) ? null : /\b(?:build|make|need|want|design|edit|create|write|develop)\b[^.?!\n]*?\s(?:for|in)\s+(?!(?:19|20)\d\d\b)(\d{1,2},?\d{3}|\d,?\d{2},\d{3})(?=\s*(?:$|[.,;!]|(?:by|before|in total|total|max|only|and)\b))/i.exec(l.s); if (m) return { at: l.at + m.index + m[0].length - m[1].length, len: m[1].length }; }
}

/* The last clear order about each feature, whatever the verb: "చాట్ తీసేయండి సెర్చ్ ఉంచండి", "remove chat keep search", "map hata do. nahi, map rakho". */
const ALSO = "(?:(?:ko|को|ni|nu|ని|ను|hi|ही|bhi|भी|ka|का|matram|మాత్రం|kuda|కూడా|alage|అలాగే|waise|वैसे|section|page|to|तो|abhi|अभी|also|please|,|" + "wapas|vapas|wapis|वापस|वापिस|(?:phir|fir) ?(?:se)?|फिर(?: से)?|dobara|दोबारा|mall?[iy]+|mallee|మళ్[లళ]ీ|th?irigi|తిరిగి|ippudu|ఇప్పుడు)\\s*)*", STOP = "(?![\\p{L}\\p{M}])";
const TAKE_FRONT = /(?<![\p{L}\p{M}])(?<neg>(?:do\s?n['’]?t|do not|never)\s+)?(?<verb>remove|drop|delete|skip|scrap|cancel|cut|omit|exclude|ditch|get rid of|take out|leave out|keep|retain|add|include|put|bring back|restore|save|need|want|leave|take|bring|(?:decided |voted )?against|no|without)\s+(?:back\s+)?(?:(?:the|a|an|any|our|my|that|this|only|just|in|both|online|live)\s+)*$/iu;
const GOES = /^(?:remove|drop|delete|skip|scrap|cancel|cut|omit|exclude|ditch|get rid|take|leave out|no$|without|.*against)/i;
/** "Leave the map in", "take the popup out", "bring the blog back": the small word behind the name says which way. */
const PARTICLE: [RegExp, RegExp, "yes" | "no"][] = [[/^leave$/i, /^\s+(?:(?:section|page|option|button|bar)\s+)?(?:in|there|on|as (?:it|they) (?:is|was|are|were))(?![\p{L}\p{M}])/iu, "yes"], [/^(?:leave|take)$/i, /^\s+(?:(?:section|page|option|button|bar)\s+)?(?:out|off|away|down)(?![\p{L}\p{M}])/iu, "no"], [/^bring$/i, /^\s+(?:(?:section|page|option|button|bar)\s+)?(?:back|in)(?![\p{L}\p{M}])/iu, "yes"]];
const BEHIND: [RegExp, "no" | "yes" | "let"][] = ([
  ["(?:add|include|ऐड|एड|యాడ్)\\s+(?:mat|मत|nahi+n?|नहीं)(?:\\s+(?:kar|कर)\\S*)?|(?:add|include|యాడ్)\\s+(?:chey+(?:akandi|[ao]d+h?u|a ?va+d+h?u)|చేయ(?:కండి|ొద్దు|వద్దు))", "no"],
  ["(?:remove|delete|cancel|drop|skip|hide|रिमूव|डिलीट|రిమూవ్|డిలీట్|క్యాన్సిల్)\\s+(?:kar|kijiye|chey|chesey|ches|कर|चे|చేయ|చేసే|చెయ్)\\S*(?!\\s+(?:mat|मत))", "no"],
  ["(?:add|include|keep|ऐड|एड|యాడ్)\\s+(?:kar|kijiye|chey|ches|कर|చేయ|చెయ్|చేసి)\\S*", "yes"],
  // The no inside or behind the verb first: "తీసేయకండి", "hatao mat", "mat hatao", "ఉంచొద్దు", "mat rakho".
  ["(?:mat|मत|na|न)\\s+(?:hata|हटा|nika+l|निकाल)\\S*|(?:hata|हटा|nika+l|निकाल)\\S*\\s+(?:mat|मत|nahi+n?|नहीं)|(?:తీసే|తీయ|తొలగించ)\\S*(?:కండి|కు|ొద్దు|వద్దు)|(?:తీసే|తొలగి)\\S*\\s+వద్దు|(?:te+s|tolagi)\\w*(?:kandi|[ao]d+h?u)|te+s\\w*\\s+va+d+h?u", "yes"],
  ["(?:mat|मत|na)\\s+(?:rakh|रख|daal|dal|डाल|laga|लगा|jod|जोड)\\S*|(?:rakh|रख|daal|dal|डाल|laga|लगा|jod|जोड)\\S*\\s+(?:mat|मत|nahi+n?|नहीं)|(?:ఉంచ|పెట్ట|చేర్చ)\\S*(?:కండి|ొద్దు|వద్దు)|(?:unch|pett|cherch)\\w*(?:akandi|[ao]d+h?u)|(?:ఉండ|పెట్ట)కూడదు|(?:und|pett)a ?ku+dad?h?u", "no"],
  ["(?:nahi+n?|nhi|नहीं|नही)(?:\\s+(?:cha+h?i\\w*|chahte|चाहि\\S*|चाहते|rakh\\w*|रख\\S*))?|va+dh?dh?u|voddu|వద్దు|అక్కర్లేదు|akkarledu", "no"],
  ["hata\\w*|हटा\\S*|nika+l\\w*|निकाल\\S*|t(?:e+|i+|h?ii?)s(?:e|i)\\w*|teeyandi|తీసే\\S*|తీసి\\S*|తీయం\\S*|tolag\\w*|తొలగి\\S*", "no"],
  ["(?:is|are)\\s+(?:not (?:needed|required|necessary)|out|gone|off)", "no"], ["(?:is|are)\\s+(?:needed|required|necessary|a must|back(?: in)?|in)", "yes"],
  ["(?:should |must |can |will )?(?:stays?|remains?)(?: in| on)?", "yes"],
  ["reh?n[ea] (?:do|de|dena|dijiye)|रहने (?:दो|दें|दीजिए|देना)", "let"],
  ["rakh\\w*|रख\\S*|v?unch\\w*|ఉంచ\\S*|v?undali|ఉండాలి|undani\\w*|ఉండని\\S*|cha+h?i\\w*|चाहि\\S*|kavali|కావాలి|daal\\w*|डाल\\S*|jod\\w*|जोड\\S*|laga\\w*|लगा\\S*|pett?(?:u|and|al|ey|es|i)\\w*|పెట్ట\\S*|జోడించ\\S*|jodinch\\w*|cherch\\w*|చేర్చ\\S*", "yes"],
] as [string, "no" | "yes" | "let"][]).map(([w, is]) => [new RegExp(`^\\s*${ALSO}(?:${w})${STOP}`, "iu"), is]);
/** What may still change it, or makes the sentence more than an order. */
const MORE_SAID = /(?<![\p{L}\p{M}])(?:it|them|both|all|everything|back|again|dono|sab|wapas|phir|rendu|malli|दोनों|सब|वापस|फिर|రెండూ|అన్నీ|మళ్ళీ|మళ్లీ)(?![\p{L}\p{M}])/iu;
/** "No, keep it as it was", "put it back", "కాదు మళ్లీ పెట్టండి": an order that names nothing speaks about the sentence before it. */
const LEAD = "^[\\s,.–—-]*(?:(?:no|wait|actually|sorry|oh|ok(?:ay)?|then|now|but|and|please|on second thoughts?|(?:i|we)(?: have|['’]ve)? changed (?:my|our) minds?|nahi+n?|arre?|ruko|ab|phir|lekin|ka+du|kani|ippudu|नहीं|रुको|अब|लेकिन|కాదు|కానీ|ఇప్పుడు)[\\s,.–—-]+)*", ENDS = "(?:\\s+(?:back|in|again|there|on|too|please|then|now|after all|as (?:it|they) (?:was|is|were|are)|the way it was|as before))*";
const AGAIN = "(?:wapas|vapas|(?:phir|fir) se|dobara|वापस|फिर से|दोबारा|mall?[iy]+|mallee|th?irigi|మళ్[లళ]ీ|తిరిగి)", IT_TOO = "(?:(?:use|usko|isko|unko|adi|danni|vatini|उसे|उसको|उनको|అది|దాన్ని|వాటిని)\\s+)?";
const IT_YES = new RegExp(`${LEAD}(?:(?:let['’]?s\\s+|we (?:will|should)\\s+)?(?:keep|put|add|bring|include|restore|retain|leave(?=\\s+\\w+\\s+(?:in|there|on|as)\\b))\\s+(?<it>it|that|them|both|(?:just |only )?one)${ENDS}|${IT_TOO}${AGAIN}\\s+(?:laga|jod|daal|dal|rakh|add|pett?|cherch|jodinch|लगा|जोड़|जोड|डाल|रख|ऐड|పెట్ట|చేర్చ|జోడించ|యాడ్)\\S*(?:\\s+(?:do|dena|dijiye|karo|kar do|cheyandi|दो|देना|दीजिए|करो|చేయండి))?)(?=[\\s,]*(?:$|(?:only |but only )?(?:if|when|once|unless|agar|अगर)(?![\\p{L}\\p{M}])))`, "iu");
const IT_NO = new RegExp(`${LEAD}(?:(?:remove|drop|delete|scrap|cut|skip|cancel|exclude|omit)\\s+(?<it>it|that|them|both)|(?:take|leave)\\s+(?<it2>it|that|them|both)\\s+(?:out|off|away))(?:\\s+(?:again|after all|please|then|too|now))*[\\s,]*$`, "iu");
type Order = "no" | "yes" | "let" | "if" | "open" | "";
export function lastOrders(text: string): { name: string; re: RegExp; stays: boolean; open?: "if" | "open"; at: number; len: number }[] {
  const said: { m: Mention; at: number; is: Order }[] = [], own: [number, number][] = [];
  let before: typeof said = [];
  for (const l of lines(text)) {
    const all = mentions(l.s), if_ = IF.test(l.s), off = l.asks || if_ || MAYBE.test(l.s) || USES.test(l.s) || HYPO.test(l.s) || WAS.test(l.s);
    const orders = all.map((m, i): { front: "no" | "yes" | ""; back: "no" | "yes" | "let" | "" } => {
      const head = l.s.slice(all[i - 1]?.end ?? 0, m.at), tail = l.s.slice(m.end, all[i + 1]?.at ?? l.s.length), f = TAKE_FRONT.exec(head), b = BEHIND.find(([re]) => re.test(tail)), verb = f?.groups!.verb ?? "";
      const small = PARTICLE.find(([v, after]) => v.test(verb) && after.test(tail)), way = /^(?:leave|take|bring)$/i.test(verb) ? small?.[2] ?? "" : f ? (GOES.test(verb) ? "no" : "yes") : "";
      // "Put chat back", "add it again", "chat malli pettandi": this "back" belongs to the order that was just read.
      const mine = f ? /^(?:\s+(?:back|again|in|out|off|after all|too|please))+(?![\p{L}\p{M}])/iu.exec(tail) : b?.[0].exec(tail); if (mine) own.push([l.at + m.end, l.at + m.end + mine[0].length]);
      if (/\bback\s/i.test(f?.[0] ?? "")) own.push([l.at + m.at - f![0].length, l.at + m.at]);
      return { front: way && f!.groups!.neg ? (way === "no" ? "yes" : "no") : way, back: b?.[1] === "no" && /(?<![\p{L}\p{M}])(?:abhi|ippudu|अभी|ఇప్పుడు)(?![\p{L}\p{M}])/iu.test(b[0].exec(tail)![0]) ? "" /* "not now" is later, not never */ : b?.[1] ?? "" };
    });
    // "Remove chat and forum", "chat aur forum hata do": names that hang together share the verb.
    const tied = (i: number) => { const gap = l.s.slice(all[i].end, all[i + 1]?.at ?? all[i].end); return !!all[i + 1] && LINKED.test(gap); };
    for (let i = 1; i < all.length; i++) if (tied(i - 1) && !orders[i].front && orders[i - 1].front && !orders[i].back) orders[i].front = orders[i - 1].front;
    for (let i = all.length - 2; i >= 0; i--) if (tied(i) && !orders[i].back && !orders[i].front && !orders[i + 1].front) orders[i].back = orders[i + 1].back;
    // A verb in front and another one behind: not sure whose it is.
    const here = all.map((m, i) => ({ m, at: l.at, is: (off || orders[i].front && orders[i].back && orders[i].front !== orders[i].back ? "" : orders[i].front || orders[i].back) as Order }));
    said.push(...here); if (all.length) before = here;
    // The order that says only "it": in its own sentence, or behind the last name after "but", "then" or a comma.
    const end = all[all.length - 1]?.end ?? 0, cut = all.length ? /^[^,]{0,30}?(?:,|\s(?=(?:but|then|and|no|actually|wait|nahi+n?|ka+du|नहीं|కాదు)\s))/iu.exec(l.s.slice(end)) : null; if (all.length && !cut) continue;
    const from = end + (cut?.[0].length ?? 0), rest = l.s.slice(from), y = IT_YES.exec(rest), n = y ? null : IT_NO.exec(rest); if (!y && !n || l.asks) continue;
    const word = (y?.groups?.it ?? n?.groups?.it ?? n?.groups?.it2 ?? "it").toLowerCase(), named = before.some(x => x.is === (y ? "no" : "yes")), about = before.filter((x, i) => named && (x.is === (y ? "no" : "yes") || !x.is) /* a name without an order of its own can be meant too */ && before.findIndex(o => o.m.name === x.m.name) === i); if (!about.length) continue;
    own.push([l.at + from, l.at + l.s.length]);
    // "Remove chat and search. Put it back": which one?
    const unsure: Order = if_ ? "if" : MAYBE.test(l.s) || about.length > 1 && !/^(?:them|both)$/.test(word) ? "open" : "";
    before = about.map(x => ({ ...x, is: unsure || (y ? "yes" : "no") })); said.push(...before);
  }
  // Only where the message both takes something out and keeps something. A single wish or a single no is read elsewhere.
  // "కాదు చాట్ పెట్టండి": the "no" in front answers what was said before, and the order behind the name is a yes.
  const pair = said.some(x => x.is === "no") && said.some(x => x.is && x.is !== "no"), answers = (x: typeof said[number]) => x.is === "yes" && /(?:^|[.!?\n])[\s,]*(?:ka+du|కాదు)[\s,]+$/iu.test(text.slice(0, x.at + x.m.at)) && !/^\s*\S*\s*(?:kavali|కావాలి)/iu.test(text.slice(x.at + x.m.end));
  if (!pair && !said.some(answers)) return [];
  const others = own.reduce((t, [a, b]) => t.slice(0, a) + " ".repeat(b - a) + t.slice(b), text), out: ReturnType<typeof lastOrders> = [];
  for (const [i, x] of said.entries()) {
    if (!x.is || !pair && !answers(x) || said.slice(i + 1).some(y => y.m.name === x.m.name)) continue;
    // "Rehne do" is "leave it": it stays only when something was taken out in so many words.
    if (MORE_SAID.test(others.slice(x.at + x.m.end).replace(/\b(?:after all|as it was)\b/gi, " "))) continue;
    out.push({ name: x.m.name, re: NAMED.find(([n]) => n === x.m.name)![1], stays: x.is !== "no", ...(x.is === "if" || x.is === "open" ? { open: x.is } : {}), at: x.at + x.m.at, len: x.m.end - x.m.at });
  }
  return out;
}
/** Who stays and who goes, when one sentence first asks for a list and then takes back what it names again. */
export function takenOut(text: string): { name: string; re: RegExp; stays: boolean; at: number; len: number }[] {
  const out: { name: string; re: RegExp; stays: boolean; at: number; len: number }[] = [];
  for (const l of lines(text)) {
    if (l.asks || IF.test(l.s) || MAYBE.test(l.s) || USES.test(l.s) || HYPO.test(l.s)) continue;
    const all = mentions(l.s); if (all.length < 2) continue;
    const again = all.findIndex((m, i) => all.slice(0, i).some(p => p.name === m.name)), first = again < 0 ? all : all.slice(0, again), end = first[first.length - 1].end, names = [...new Set(first.map(m => m.name))];
    if (names.length < 2) continue;
    // The list has to be a wish: "add a cart and a gallery", "blog aur chat daal do".
    const head = l.s.slice(0, end), rest = l.s.slice(end), want = WISH.exec(rest), no = [DROP.exec(rest), NOT.exec(rest)].filter(Boolean).map(m => m!.index).sort((a, b) => a - b)[0] ?? Infinity;
    if (NOT.test(head) || DROP.test(head) || !WISH.test(head) && !(want && want.index < no)) continue;
    let gone: string[] = [];
    if (again < 0) { if (!BOTH.test(rest) || !DROP.test(rest) || KEEP.test(rest)) continue; gone = names; }
    else {
      const twice = all.slice(again), gap = l.s.slice(end, twice[0].at); if (KEEP.test(rest)) continue;
      // "… remove the cart and the map": the names that hang together.
      let n = 1; while (n < twice.length && LINKED.test(l.s.slice(twice[n - 1].end, twice[n].at))) n++;
      const tail = l.s.slice(twice[n - 1].end, twice[n]?.at ?? l.s.length);
      if (!(NO_FRONT.test(gap) && !STAYS.test(tail)) && !behind(tail) || n < twice.length) continue;
      // "… cart hata do nahi rehne do": more was said after it.
      gone = twice.slice(0, n).map(m => m.name);
    }
    const after = text.slice(l.at + l.s.length);
    for (const m of first.filter((m, i) => first.findIndex(x => x.name === m.name) === i)) {
      const re = NAMED.find(([n]) => n === m.name)![1], stays = !gone.includes(m.name);
      // A later sentence can change it again. Then the rules that read the whole text decide.
      if (re.test(after) || /(?<![\p{L}\p{M}])(?:it|them|both|all|everything|back|again|dono|sab|wapas|phir|rendu|malli|दोनों|सब|वापस|फिर|రెండూ|అన్నీ|మళ్ళీ|మళ్లీ)(?![\p{L}\p{M}])/iu.test(after) || IF.test(after)) continue;
      out.push({ name: m.name, re, stays, at: l.at + m.at, len: m.end - m.at });
    }
  }
  return out;
}

/* "Add a gallery, no text on the gallery": the no is about a detail, and the gallery stays. */
const DETAIL = "(?:text|captions?|titles?|video|videos|music|sound|audio|comments?|ads?|adverts?|prices?|dates?|names?|pop-?ups?|animations?|sliders?|watermarks?|logos?|borders?|filters?|people|faces|stock (?:photos|images)|autoplay)";
const PLACE = "(?:home ?page|front page|first page|landing page|main page|top|header|footer|side ?bar|menu|navigation)";
const ON_IT = new RegExp(`(?<![\\p{L}\\p{M}])(?:no|without|don['’]?t (?:want|need|put|add|show)(?: any)?|do not (?:want|need|put|add|show)(?: any)?)\\s+(?:any\\s+)?${DETAIL}(?:\\s+(?:or|and)\\s+${DETAIL})?\\s+(?:on|in|inside|under|for|over|with)\\s+(?:the\\s+|our\\s+|my\\s+)?$`, "iu");
const PUT = /(?:don['’]?t|do not|not)\s+(?:put|place|show|keep|have)\s+(?:the\s+|our\s+|my\s+)?$/iu, THERE = new RegExp(`^\\s+(?:section\\s+)?(?:on|in|at)\\s+(?:the\\s+)?${PLACE}(?![\\p{L}\\p{M}])`, "iu");
const REMAINS = /^\s+(?:section\s+)?(?:should|must|has to|will|can)\s+(?:stay|remain|be kept)(?![\p{L}\p{M}])/iu;
/** The feature that stays, and the words about its detail when there are any. */
export function onlyDetail(text: string): { name: string; re: RegExp; at: number; len: number; said?: { at: number; len: number } }[] {
  const seen = new Map<string, Mention>(), out: ReturnType<typeof onlyDetail> = [];
  for (const l of lines(text)) for (const m of l.asks || IF.test(l.s) || MAYBE.test(l.s) || HYPO.test(l.s) ? [] : mentions(l.s)) {
    const front = l.s.slice(0, m.at), tail = l.s.slice(m.end), first = seen.get(m.name), on = ON_IT.exec(front), put = THERE.exec(tail) && PUT.exec(front);
    if (!first) { if (!NOT.test(front.slice(-25)) && WISH.test(front) && !DROP.test(front)) seen.set(m.name, { ...m, at: l.at + m.at, end: l.at + m.end }); continue; }
    if (on || put || REMAINS.test(tail) && !DROP.test(l.s)) {
      const start = on ? on.index : put ? put.index : 0, end = put ? m.end + THERE.exec(tail)![0].length : m.end;
      out.push({ name: m.name, re: NAMED.find(([n]) => n === m.name)![1], at: first.at, len: first.end - first.at, said: on || put ? { at: l.at + start, len: end - start } : undefined });
    } else { // said again in another way: the other rules decide
      for (let i = out.length - 1; i >= 0; i--) if (out[i].name === m.name) out.splice(i, 1);
      if (NOT.test(l.s) || DROP.test(l.s)) seen.delete(m.name);
    }
  }
  return out;
}

const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)", A_DAY = `(?:\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTH}|${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?)(?![\\p{L}\\d])`;
/** A book, an album or a product is launched too. "Website launch" is the work itself. */
const LAUNCH = "(?<!(?:web ?site|site|app|page|portal|web ?shop|online (?:store|shop))\\s)(?:launch|release)";
const FOR_EVENT = new RegExp(`(?:by|before)\\s+(${A_DAY})([^.?!\\n\\d]{0,12}(?<![\\p{L}])(?:for|as|because|since)\\s[^.?!\\n\\d]{0,30}?(?:opening|inauguration|ceremony|event|function|wedding|party|festival|fair|exhibition|show|concert|match|workshop|conference|expo|sale|anniversary|play|${LAUNCH})(?:\\s+(?:is|on|day|date|party)){0,2}\\s+)(${A_DAY})`, "iu");
const TWO_DAYS = new RegExp(`(?<![\\p{L}])(?:opening|inauguration|launch party|ceremony|event|function|wedding|shaadi|shadi|pelli|party|festival|fair|mela|exhibition|birthday|puja|pooja|show|concert|match|tournament|workshop|conference|expo|sale|race|marathon|camp|reunion|graduation|market|meetup|gala|celebration|anniversary|exam|play|premiere|tasting|screening|reading|contest|competition|drive|parade|${LAUNCH})(?:\\s+(?:ceremony|is|on|day|date|party|hai)){0,2}\\s+(${A_DAY})([^.?!\\n]{3,60}?)(${A_DAY})([^.?!\\n]{0,25})`, "iu");
const NATIVE_DAY = /(?<![\p{L}\p{M}\d])(?:\d{1,2}\s+(?:जनवरी|फरवरी|फ़रवरी|मार्च|अप्रैल|मई|जून|जुलाई|अगस्त|सितंबर|सितम्बर|अक्टूबर|नवंबर|नवम्बर|दिसंबर|दिसम्बर)|(?:జనవరి|ఫిబ్రవరి|మార్చి|ఏప్రిల్|మే|జూన్|జూలై|జులై|ఆగస్టు|ఆగస్ట్|సెప్టెంబర్|అక్టోబర్|నవంబర్|డిసెంబర్)\s+\d{1,2})/gu;
/** "లోగో ఆగస్టు 18 లోపు ఇవ్వండి ఎందుకంటే ఎగ్జిబిషన్ ఆగస్టు 25న": "by" one day and "on" the other. The day with the "by" is the delivery. */
export function byAndOn(text: string): { event: { at: number; len: number }; due: { at: number; len: number } } | undefined {
  const all = [...text.matchAll(NATIVE_DAY)]; if (all.length !== 2 || all[0][0].replace(/\s+/g, " ") === all[1][0].replace(/\s+/g, " ") || lines(text).some(l => (l.asks || IF.test(l.s) || MAYBE.test(l.s) || NOT.test(l.s)) && all.some(m => m.index! >= l.at && m.index! < l.at + l.s.length))) return;
  const after = (m: RegExpMatchArray) => text.slice(m.index! + m[0].length), by = all.filter(m => /^\s*(?:తేదీ\s*)?(?:లోపు|లోగా|కల్లా|तक|से पहले)/u.test(after(m))), on = all.filter(m => /^\s*(?:న(?![\p{L}\p{M}])|को(?![\p{L}\p{M}]))/u.test(after(m)));
  return by.length === 1 && on.length === 1 && by[0] !== on[0] ? { event: { at: on[0].index!, len: on[0][0].length }, due: { at: by[0].index!, len: by[0][0].length } } : undefined;
}
/** "Opening ceremony 12 March need the site live by 8 March": one day is the event, the other one the delivery. */
export function eventAndDue(text: string): { event: { at: number; len: number }; due: { at: number; len: number } } | undefined {
  const f = FOR_EVENT.exec(text);
  // "The website is needed by 13 May for our book launch on 21 May"
  if (f && [...text.matchAll(new RegExp(A_DAY, "giu"))].length === 2) { const l = lines(text).find(x => f.index >= x.at && f.index < x.at + x.s.length); if (l && !l.asks && !NOT.test(l.s) && !IF.test(l.s) && !MAYBE.test(l.s) && /\b(?:web ?site|site|app|logo|store|work|design|poster|everything)\b/i.test(text.slice(l.at, f.index))) { const due = f.index + f[0].indexOf(f[1]), ev = f.index + f[0].length - f[3].length; return { event: { at: ev, len: f[3].length }, due: { at: due, len: f[1].length } }; } }
  const m = TWO_DAYS.exec(text); if (!m || [...text.matchAll(new RegExp(A_DAY, "giu"))].length !== 2) return;
  const said = m[2] + " | " + m[4]; if (!/\b(?:web ?site|site|app|logo|store|work|design|poster|page|video|banner|flyer|brochure|everything)\b/i.test(m[2]) || !/\b(?:by|before|ready|live|deliver\w*|deadline|tak|lopu|lope|ki kavali|complete|done)\b/i.test(said) || NOT.test(said) || IF.test(said) || MAYBE.test(said) || /\b(?:or|to|ya|leda)\s*$/i.test(m[2])) return;
  const due = m.index + m[0].length - m[4].length - m[3].length;
  return { event: { at: due - m[2].length - m[1].length, len: m[1].length }, due: { at: due, len: m[3].length } };
}

/** "The studio next door asked ₹55,000, our budget is not decided": whose amount it is. */
const OTHERS = /(?<![\p{L}\p{M}])(?:other|another|different|dusr[aei]|doosr[aei]|vere|inko|next door|old|previous|दूसर\S*|पास वाले|बगल\S*|और एक|వేరే|ఇంకో|పక్క\S*|మరో)\s+(?:\S+\s+)?(?:studio|agency|company|freelancer|developer|designer|shop|team|firm|स्टूडियो|एजेंसी|कंपनी|फ्रीलांसर|डेवलपर|डिजाइनर|दुकान|స్టూడియో|ఏజెన్సీ|కంపెనీ|ఫ్రీలాన్సర్|డెవలపర్|డిజైనర్|షాప్)(?:\s+(?:ne|vallu|wale|वाले|ने|వాళ్ళు|వాళ్లు|వారు))*\s+(?:₹|rs\.?\s*)?[\d,.]*\s*$/iu, ASKED = /^\s*(?:k|lakh|hazaa?r|हजार|हज़ार|వేలు|rs|rupees|रुपये|రూపాయలు)?\s*(?:\S+\s+)?(?:asked|quoted|said|charg\w*|maang\w*|mang\w*|bola|bole|diya|adig\w*|chepp\w*|मांग\S*|माँग\S*|बोल\S*|बता\S*|कहा|అడిగ\S*|చెప్ప\S*|అన్నారు)/iu;
const SUM = /(?:₹\s*|(?<!\p{L})rs\.?\s*)?(?<![\d.,\p{L}])\d[\d,]*(?:\.\d+)?(?:\s*(?:k(?!\p{L})|thousand|lakhs?|lacs?|ha[zj]+a*r|velu|vela|हज़ार|हजार|हज़ार|लाख|వేలు|వేల|లక్షలు|లక్షల|లక్ష))?/giu;
const EDGE = "(?<![\\p{L}\\p{M}])", Q = "(?![\\p{L}\\p{M}])";
/** Somebody else who names prices: another company, the last freelancer, a competitor, "they". */
const RIVAL = new RegExp(`${EDGE}(?:(?:an)?other|different|last|previous|old|earlier|former|dusr[aei]|doosr[aei]|pi[ck]?chh?l[aei]|purane|vere|inko|maro|patha|दूसर[\\p{L}\\p{M}]*|पिछल[\\p{L}\\p{M}]*|पुरान[\\p{L}\\p{M}]*|వేరే|ఇంకో|మరో|పాత)\\s+(?:[\\p{L}\\p{M}]+\\s+)?(?:studio|agency|company|freelancer|developer|designer|vendor|team|firm|guy|person|shop|editor|స్టూడియో|ఏజెన్సీ|కంపెనీ|ఫ్రీలాన్సర్|డెవలపర్|డిజైనర్|स्टूडियो|एजेंसी|कंपनी|कम्पनी|फ्रीलांसर|डेवलपर|डिजाइनर|डिज़ाइनर)[\\p{L}\\p{M}]*|${EDGE}(?:competitors?|rivals?|some(?:one|body)(?: else)?|kisi(?:\\s+(?:aur|dusre))?\\s+ne|evaro|किसी(?:\\s+(?:और|दूसरे))?\\s+ने|ఎవరో|they|vall?u|va+l?lu|unhone|unho+n ne|उन्होंने|వాళ్ల?ు|వాళ్ళు|వారు)${Q}`, "giu");
const NAMES_IT = new RegExp(`${EDGE}(?:asked|asks|asking|quoted|quotes?|wanted|wants|said|says|told|charg\\w*|demand\\w*|ma+ng\\w*|bol[aei]|bata\\w*|adig\\w*|ann?a+ru|annadu|chep+\\w*|मांग\\S*|माँग\\S*|बोल\\S*|बता\\S*|कहा|అడిగ\\S*|అన్నా\\S*|చెప్ప\\S*|కోట్)${Q}`, "iu");
const OUR_SUM = new RegExp(`${EDGE}(?:budget|we|i|my|our|ours|humara|hamara|mera|hum|maa|naa|ma|na|memu|nenu|बजट|हमारा|मेरा|हम|मैं|మా|నా|మేము|నేను|బడ్జెట్)${Q}`, "iu"), OUR_LIMIT = new RegExp(`${EDGE}(?:budget|(?:we|i|hum|main) (?:can|could|have|will|de|only)|spend|afford|ivva\\w*|istam\\w*|petta ?galam|de sakt\\w*|kharcha|बजट|दे सक\\S*|खर्च|బడ్జెట్|ఇవ్వగల\\S*|ఇస్తా\\S*|ఖర్చు)${Q}`, "iu");
interface Priced { at: number; len: number; theirs: boolean; ours: boolean; /** the whole thought: "another company asked 46k" */ from: number; to: number }
/** Every amount with its owner. The words between two amounts belong to the one that their verb or name points at, not to the nearest. */
function owners(text: string): Priced[] {
  const out: Priced[] = [];
  for (const l of lines(text)) {
    const all = [...l.s.matchAll(SUM)];
    all.forEach((m, i) => {
      const end = m.index! + m[0].length, head = l.s.slice(all[i - 1] ? all[i - 1].index! + all[i - 1][0].length : 0, m.index!), tail = l.s.slice(end, all[i + 1]?.index ?? l.s.length), who = [...head.matchAll(RIVAL)].pop(), near = who ? head.slice(who.index! + who[0].length) : "";
      const theirs = !!who && !OUR_SUM.test(near) && (NAMES_IT.test(near) || NAMES_IT.test(tail.trim().split(/\s+/).slice(0, 2).join(" ")) && !OUR_SUM.test(tail.trim().split(/\s+/)[0] ?? ""));
      const front = who ? near : head;
      const verb = theirs ? /^\s*(?:\S+\s+)?\S+/.exec(tail)?.[0] ?? "" : "", said = verb.split(/(?<=\S)(?=\s)/).findIndex(w => NAMES_IT.test(w)), over = said < 0 ? 0 : verb.split(/(?<=\S)(?=\s)/).slice(0, said + 1).join("").length;
      out.push({ at: l.at + m.index!, len: m[0].length, from: l.at + (theirs ? m.index! - head.length + who!.index! : m.index!), to: l.at + end + over, theirs, ours: !theirs && (OUR_LIMIT.test(front) || OUR_LIMIT.test(tail.trim().split(/\s+/).slice(0, 2).join(" ")) && !RIVAL.test(tail.trim().split(/\s+/).slice(0, 2).join(" "))) });
      RIVAL.lastIndex = 0;
    });
  }
  return out;
}
/** The text without the prices of others, when the client names an own amount next to them. All positions stay the same. */
export function withoutTheirs(text: string): string {
  const all = owners(text); if (!all.some(x => x.theirs) || !all.some(x => x.ours)) return text;
  return all.filter(x => x.theirs && !/\b(?:accept\w*|agree\w*|approved?|match(?:ed|ing)?)\b/i.test(lines(text).find(l => x.at >= l.at && x.at < l.at + l.s.length)?.s ?? "")).reduce((t, x) => t.slice(0, x.from) + " ".repeat(x.to - x.from) + t.slice(x.to), text);
}
export const othersPrice = (text: string, start: number, len: number) => owners(text).some(x => x.theirs && x.at < start + len && x.at + x.len > start) || othersOld(text, start, len);
const othersOld = (text: string, start: number, len: number) => { const digit = text.slice(start, start + len).search(/\d/), at = start + Math.max(0, digit), from = Math.max(text.lastIndexOf("\n", at - 1), text.lastIndexOf(". ", at - 1)) + 1; return OTHERS.test(text.slice(from, at)) && ASKED.test(text.slice(at).replace(/^\s*(?:₹|rs\.?)?\s*[\d,.]+/i, "")); };
