import { inNoList, SWAPPED } from "./stance";
import type { NativeFind } from "./native";

/**
 * Hindi and Telugu typed in English letters: "gallery daal do", "login vaddu", "rendu sarlu changes".
 * In both languages the verb comes after the thing, so the first verb after a word decides whether it is wanted.
 */
const WISH = "chah?iy?ey?|chaiy?e|daal(?:o|na|do|iye)?|dal(?:o|na)?\\s?do|dalna|lagao|lagana|laga\\s?(?:do|dena|dijiye|dijiyega)|rakh(?:o|na|do|iye|enge)|dikh(?:ana|ao|na|ni|ne|e)|hon[aie]|jod(?:o|na|do)?|banao|banana|banani|bana\\s?(?:do|dena|dijiye)|banwan[ai]|add\\s+kar\\w*|karo|kar\\s?(?:do|dena|dijiye)|aaye|aana|aani|mile|kaa?vali|kaa?vaali|kaa?valsindhe|pett(?:andi|ali|u)|petta(?:ndi|li)|undaa?li|cheyy?(?:andi|ali|aali)|chey(?:andi|ali)|chupinch\\w*|raa?vaa?li|ivvandi|add\\s+chey\\w*";
const NOT = "t(?:ee|i)se(?:si|sey\\w*)|na?hi+n?|nai|mat|na\\s+(?:ho|dalna|lagana)|hata\\s?(?:o|do|dena|na)|nikaa?l\\s?(?:o|do|dena|na)|va?ddh?u|vo?ddu|avasaram\\s+le(?:du|dhu)|akkar\\s?le\\w*|le(?:du|kunda)|th?ee?se(?:y+andi|yali|ddam)|th?iseyandi";
/** After these the word is something else: a thing that exists, or that the client sends. */
const OTHER = "hai|hain|tha|thi|undi|unnayi|unnai|bhej\\w*|de\\s?(?:dunga|dungi|denge)|dunga|dungi|denge|pampi\\w*|pampu\\w*|ista\\w*|istha\\w*|likh\\w*|ray\\w*";
const VERB = new RegExp(`\\b(?:(${NOT})|(${WISH})|(${OTHER}))\\b`, "i");
/** "Gallery mat hatana", "blog teeseyakandi": it stays. */
const STAYS = /^[^.?!।\n,;]{0,14}?\b(?:mat\s+(?:hata|nikaa?l)\w*|hatana\s+mat|nikaa?lna\s+mat|th?ee?se(?:ya|yya)k\w*|th?iyak\w*|th?ee?yo?ddu)\b/i;

const THINGS: [string, string][] = [
  ["(?:photo |image )?galler(?:y|ies)", "Gallery"], ["whats?\\s?app\\s+(?:chat\\s+)?(?:button|link|icon|chat|option)", "WhatsApp button"], ["(?:push\\s+)?notifications?", "Notifications"],
  ["cash on delivery|cod", "Cash on delivery"], ["wish\\s?list", "Wishlist"], ["search\\s+(?:bar|option|box|button)", "Search"], ["(?:google\\s+|location\\s+)maps?", "Map"], ["(?:customer\\s+)?(?:reviews?|testimonials?)(?:\\s+section)?", "Reviews"],
  ["coupons?(?:\\s+codes?)?", "Coupon codes"], ["(?:enquiry|inquiry)\\s+form", "Enquiry form"], ["feedback\\s+form", "Feedback form"], ["live\\s+chat|chat\\s+(?:option|feature|support|widget|box)", "Chat"], ["(?:live\\s+|driver\\s+|order\\s+|gps\\s+)?tracking", "Tracking"],
  ["(?:product\\s+)?catalog(?:ue)?", "Product catalogue"], ["dark\\s+mode", "Dark mode"], ["newsletter", "Newsletter"], ["social\\s+media\\s+(?:links?|icons?|buttons?)", "Social media links"], ["(?:image\\s+)?slider", "Image slider"], ["menu\\s+page|(?:food\\s+|digital\\s+)menu", "Menu page"], ["faq", "FAQ"],
];
export const ROMAN_THINGS = new Set(THINGS.map(x => x[1]));
const N: Record<string, number> = { ek: 1, do: 2, teen: 3, char: 4, chaar: 4, panch: 5, paanch: 5, oka: 1, okati: 1, rendu: 2, moodu: 3, mudu: 3, naalugu: 4, nalugu: 4, aidu: 5, chhe: 6, chhah: 6, saat: 7, aath: 8, aaru: 6, yedu: 7, one: 1, two: 2, three: 3, four: 4, five: 5 };
const NUM = `(?:\\d{1,2}|${Object.keys(N).join("|")})`;
const toN = (s: string) => (/^\d/.test(s) ? Number(s) : Object.entries(N).find(([k]) => new RegExp(`^(?:${k})$`, "i").test(s))?.[1] ?? 0);
const LANGS = "english|hindi|telugu|tamil|kannada|malayalam|marathi|bengali|gujarati|punjabi|urdu";
const cap = (s: string) => s[0].toUpperCase() + s.slice(1).toLowerCase();

export function romanFinds(t: string): NativeFind[] {
  const out: NativeFind[] = [];
  const add = (category: NativeFind["category"], text: string, status: NativeFind["status"], index: number, len: number, why: string, key?: string) => out.push({ category, text, status, index, len, why, key });
  for (const s of t.matchAll(/[^.?!।\n]+(?:\.(?=\d)[^.?!।\n]+)*/g)) {
    const line = s[0], at = s.index!, all = (re: string) => [...line.matchAll(new RegExp(re, "gi"))];
    for (const [re, label] of THINGS) for (const m of all(`\\b(?:${re})`)) {
      const rest = line.slice(m.index! + m[0].length); if (/^[a-z]{4}/i.test(rest)) continue;
      if (STAYS.test(rest)) { add("feature", label, "Confirmed", at + m.index!, m[0].length, "The client wants to keep this."); break; }
      // "Don't include a blog, gallery or contact form", in English.
      if ((inNoList(line.slice(0, m.index!), rest) || SWAPPED.test(line.slice(0, m.index!))) && !/^\s+(?:changes?|issues?|problems?|yet)\b/i.test(rest)) { add("feature", "Excluded: " + label.toLowerCase().replace("whatsapp", "WhatsApp"), "Confirmed", at + m.index!, m[0].length, "The client says they do not want this. Keep it out of the scope."); break; }
      const v = rest.match(VERB); if (!v || v[3]) continue;
      const end = m[0].length + v.index! + v[0].length, near = end <= 60;
      if (v[1]) add("feature", "Excluded: " + label.toLowerCase().replace("whatsapp", "WhatsApp"), "Confirmed", at + m.index!, near ? end : m[0].length, "The client says they do not want this. Keep it out of the scope.");
      else add("feature", label, "Confirmed", at + m.index!, m[0].length, "The capability is explicitly requested. Implementation details may remain open.");
      break;
    }
    const rounds = all(`\\b(${NUM})\\s+(?:baa?r|saa?rlu|saa?ri|times?|rounds?)\\s+(?:tak\\s+|varaku\\s+)?(?:free\\s+)?(?:changes?|edits?|corrections?|revisions?|badlav|marpulu)\\b`)[0];
    if (rounds) add("deliverable", "Revisions: " + toN(rounds[1]), "Confirmed", at + rounds.index!, rounds[0].length, "The number of revisions is stated.", "revisions");
    const names = [...new Set(all(`\\b(?:${LANGS})\\b`).map(m => cap(m[0])))];
    if (names.length > 1 && /\b(?:dono|donon|rendu|rendin?ti\w*|languages?|bhasha\w*|versions?|mein|me|lo)\b/i.test(line) && new RegExp(`\\b(?:${WISH})\\b`, "i").test(line)) {
      const ls = all(`\\b(?:${LANGS})\\b`), a = ls[0].index!, z = ls[ls.length - 1]; add("deliverable", "Languages: " + names.join(", "), "Confirmed", at + a, z.index! + z[0].length - a, "Every language is a full version of the text. Agree on who translates it.", "languages");
    }
    const own = line.match(/\b(domain|hosting)\b(?:\s+(?:(?:aur|and|mariyu|&)\s+)?(domain|hosting))?[^,;]{0,16}?\b(?:(?:mere|hamare|humare)\s+paa?s\s+(?:hai|hain|already)|(?:naa?|maa?)\s+(?:daggara|dagara)\s+(?:undi|unnayi|unnai|already)|le\s+(?:liya|rakha|chuk\w*)|konn(?:anu|am)|th?ee?suk\w*nn(?:anu|am))\b/i);
    if (own) add("responsibility", `The client already has the ${[own[1], own[2]].filter(Boolean).join(" and ").toLowerCase()}`, "Confirmed", at + own.index!, own[0].length, "The client says they have this. Ask for the access.", "hosting");
    const write = line.match(/\b(?:content|text|matter)\b[^,;]{0,12}?\b(?:aa?p(?:ko|hi)?|tum|meer[ue])\s+(?:hi\s+|likh\w*|ray\w*|raa?y\w*)(?:\s+(?:do|dena|dijiye|cheyyandi))?/i);
    if (write) add("responsibility", "You write the content", "Confirmed", at + write.index!, write[0].length, "The client asks you to write the text. Include this work in your price.");
    if (!/\b(?:hosting|domain|server|ads?|advance|maintenance|extra|agar|aithe|ayithe)\b/i.test(line)) {
      const most = line.match(/((?:₹|rs\.?\s?)?\d[\d,]*(?:\.\d+)?\s?(?:k|hazaa?r|hajaa?r|velu|lakhs?|lakshalu)?)\s+(?:(?:rupees|rs|rupaye)\s+)?(?:se\s+(?:zy?a+da|jy?a+da|upar)\s+(?:na?hi+n?|mat)\b(?:\s+(?:de|ho|hoga|kar)\b\w*(?:\s+\w*(?:unga|ungi|enge|sakt\w+))?)?|kante\s+(?:ekk?uva|ekuva)\s+(?:ivva\w*|avv\w*|kaa?d\w*|vaddh?u|le\w*))/i);
      const fixed = line.match(/((?:₹|rs\.?\s?)?\d[\d,]*(?:\.\d+)?\s?(?:k|hazaa?r|hajaa?r|velu|lakhs?|lakshalu)?)\s+(?:ki\s+|ke\s+|mein\s+|lo\s+)?(?:fix|final|pakka)\s+(?:ches\w+|chedd?am|kiya|kar\s+(?:diya|liya)|hua|ho\s+gaya|ayindi|hai)\b/i), b = most ?? fixed;
      if (b) add("constraint", "Budget: " + b[1].trim(), "Confirmed", at + b.index!, b[0].length, most ? "The most the client wants to pay." : "A specific amount is stated.", "budget");
    }
    const soon = line.match(/\b(?:vac+h+e|ee|ii|agle|is|isi)\s+(?:nela|vaa?ram|mahine|hafte)\b(?:\s+(?:ki\s+)?\d{1,2}(?:\s*(?:tarikh|tareekh|va\s+tedi|tedi|na))?(?:\s*(?:tak|lopu|varaku|kalla))?|\s*(?:tak|lopu|varaku|kalla))/i);
    if (soon) add("date", `Deadline wording: “${soon[0].trim()}”`, "Unclear", at + soon.index!, soon[0].length, "Not a full date. Ask for the day and the month.", "deadline");
  }
  return out;
}
