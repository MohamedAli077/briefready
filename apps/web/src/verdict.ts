/**
 * One small grammar for Hindi, Telugu and mixed typing, in either script. Every word gets a kind (a feature, "want", "no", "remove",
 * "later", "unsure", "if" …), and the order of the kinds says what the client decided. The last thing said about a feature counts.
 * Words it does not know make it careful: then it says "unsure" or nothing, never yes.
 */
export type Verdict = "yes" | "no" | "later" | "if" | "unsure";
export interface Said { label: string; verdict: Verdict; /** Where the deciding words stand. */ at: number; len: number; /** The mention itself. */ from: number; /** Every word was understood. */ sure?: boolean }

/** One spelling for the many ways people type: "vaddhu", "waddu" and "vaddu"; "chahiye", "chaahiye" and "chaiye". */
const plain = (w: string) => w.toLowerCase().normalize("NFC").replace(/[\u200b-\u200d\u093c'’]/g, "").replace(/ँ/g, "ं")
  .replace(/aa+/g, "a").replace(/ee+/g, "i").replace(/oo+/g, "u").replace(/chh?/g, "c").replace(/([tdbkgps])h/g, "$1").replace(/w/g, "v").replace(/z/g, "j").replace(/([a-z])\1+/g, "$1");

type Kind = "F" | "WANT" | "NEG" | "REMOVE" | "KEEP" | "NOADD" | "WITHOUT" | "NEED" | "LATER" | "NOW" | "UNSURE" | "IF" | "PRON" | "FILL" | "IN" | "OF" | "BE" | "JOIN" | "HAVE" | "BACK" | "ENOUGH" | "?";
// Written the way plain() leaves them. A star keeps the end open, because Telugu and Hindi add endings to words.
const KINDS: [Kind, string][] = [
  ["KEEP", "undanivandi undaniyandi undanivu undaniyi undanivali ఉండనివ్వండి ఉండనివ్వు ఉండనీయండి ఉండనీ uncandi uncali uncu unchandi unchali ఉంచండి ఉంచాలి ఉంచు marcipok* maricipok* marcipodu మర్చిపోక* మరచిపోక* మరిచిపోక* మర్చిపోవద్దు tiseyak* tisiveyak* tiyak* tiyodu tiyavadu tolagincak* tolagincodu తీసేయకండి తీసేయకు* తీసెయ్యక* తీసివేయక* తీయక* తీయొద్దు తీయవద్దు తొలగించక* తొలగించవద్దు తొలగించొద్దు"],
  ["NOADD", "petak* petodu petavadu ceyak* ceyodu ceyavadu veyak* veyodu పెట్టక* పెట్టొద్దు పెట్టవద్దు చేయక* చెయ్యక* చేయొద్దు చెయ్యొద్దు చేయవద్దు వేయక* వేయొద్దు వేయవద్దు జోడించక* జోడించవద్దు చేర్చవద్దు చేర్చక*"],
  ["WITHOUT", "bina bagair vagair lekunda lekuna without बिना बगैर లేకుండా లేకుండ"],
  ["NEG", "vade vadde వద్దే katam khatam ख़त्म खत्म nahi nahin nai nhi nahi* mat vadu vadul* vadand* vadam* odu vodu ledu kadu nako नहीं नही मत ना न వద్దు వద్దం* వద్దు* ఒద్దు లేదు కాదు లేవు"],
  ["NOADD", "akarledu akaraledu avasaramledu anavasaram అక్కర్లేదు అక్కరలేదు అక్కర్లేద* అవసరంలేదు అనవసరం"],
  ["REMOVE", "hata* hatva* nikal* nikaal* cod codo codna codiye codenge codke codi mana manaa remove* drop cancel* delete skip scrap tisey* tises* tisei* tisi* tisay* tiyandi tiyali tesey* tolagi* marcipo* maricipo* vadile* vadili* bul bulna bulja buljao hatado radu मना हटा* हटव* निकाल* छोड़* छोड़* कैंसल कैंसिल* रद्द भूल* तीसे* रिमूव డిలీట్ తీసే* తీసెయ్* తీసివే* తీయండి తీయాలి తొలగి* తొలిగి* మర్చిపో* మరచిపో* మరిచిపో* వదిలే* వదిలి* క్యాన్సిల్ కాన్సిల్ రద్దు రిమూవ్"],
  ["ENOUGH", "calu kafi enough okate okkate ఒక్కటే काफी काफ़ी చాలు"],
  ["BACK", "vapas vapis वापस వాపస్ వెనక్కి"],
  ["NEED", "jarurat jarurt jarorat avasyakta avasaram akara akar need जरूरत आवश्यकता అవసరం అక్కర"],
  ["LATER", "caran rendo dasa daso dasalo dusre dusri चरण दूसरे दूसरी రెండో రెండవ దశ దశలో later bad badme badmein tarvata taruvata tarvat* taravata tarvatha tarvada agle agli agla next phase vace aage बाद अगले अगली अगला आगे भविष्य తర్వాత తరువాత తరవాత వచ్చే తర్వాతి భవిష్యత్తులో"],
  ["NOW", "ab अब abi abhi filhal filal ipudu ipatiki ipudiki ipatlo ipudala prastutam prastutaniki now currently अभी फिलहाल इस समय ఇప్పుడు ఇప్పటికి ఇప్పట్లో ఇప్పుడే ప్రస్తుతం ప్రస్తుతానికి ఇప్పుడప్పుడే"],
  ["UNSURE", "vada vadda kavala petala ceyala petalo pettalo ceyalo undalo kavalo పెట్టాలో కావాలో ఉండాలో చేయాలో వేయాలో leda soca soci soco socna socte socta socunga socenge soc muskil masakat jamela kastam kasta meheng* mahang* bekar pucho pucna pucni pucne puck* pucenge puckar dek* sayad maybe pata alocis* aloci* cudam cudali cusi cuda* cusk* anuku* teliyadu teliyatledu telidu telika* bahusa doubt dout confuse* confusion decide discuss optional fence पूछ* मुश्किल महंगा महंगी झंझट बेकार सोच* देखते देखेंगे देखेंग* देखूंगा देखना शायद पता तय वैकल्पिक मन विचार వద్దా కావాలా పెట్టాలా చేయాలా చెయ్యాలా ఉండాలా అడిగి అడగాలి కష్టం కష్ట* ఖరీదు adigi adagali ఆలోచ* చూద్దాం చూడాలి చూసి* చూస్తా* అనుకు* అనుకొ* తెలియదు తెలియట్లేదు తెలీదు బహుశా డౌట్ సందేహ* నిర్ణయ* ఖరారు చర్చ*"],
  ["IF", "iste vaste veste unte avte ayte aite kudirte icake vacake ceppake ceppaka agar yadi jab tabi tab if once when unless okavela अगर यदि जब तभी तब ఒకవేళ"],
  ["WANT", "kacitanga kachitanga kaccitanga tapanisari tappanisari కచ్చితంగా ఖచ్చితంగా తప్పనిసరి తప్పనిసరిగా పక్కా important impartant mukyam mukhyam pradanam अहम महत्वपूर्ण ज़रूरी जरूरी ముఖ్యం ప్రధానం matters banega banegi banenge rahega rahegi rahenge untundi petadam ceyadam cahiye caiye cahie caie cahye ciye cahta cahte cahti kavali kavali* kaval* kavalsi* undali undal* pet* ceyandi ceyali ceyi cey cesey* veyandi veyali add include need laga* lagva* dal* jod* jodi* banao banana bana banado banva* rak* paka paki pake jarur jaruri dika* cupi* cupa* lena leni lene milna must karna kardo karvana unci unce petu cahunga cahungi रहेगा रहेगी रहेंगे चाहिए चाहिये चाहि* लगा* लगव* डाल* जोड़* जोड़* बनाओ बनाइए बनाइये बनाएं बनाएँ banaiye banaiyega banaye बनाना बनान* बना बनव* रखना रखो रखें रखन* रखि* जरूर* दिखा* लेना लेनी पक्का पक्की ऐड साथ sat kavale ఉంటుంది పెట్టడ* చేయడ* పెట్టించ* కావాలి కావాల* కావలె కావలి ఉండాలి ఉండాల* పెట్టండి పెట్టు పెట్టాలి పెట్టాల* చేయండి చేయాలి చెయ్యండి చెయ్యాలి చేయి చేర్చండి చేర్చు చేర్చాలి జోడించండి జోడించు జోడించాలి యాడ్ వేయండి ఇవ్వండి చూపి* చూపా* తప్పకుండా"],
  ["PRON", "it that them this use usko ise isko vo voh ye yeh unko uska iska adi dani dani* dan* avi vatini idi उसे उसको इसे इसको वो वह ये यह उन्हें उसका इसका అది దాన్ని దానిని దాని అవి వాటిని ఇది దీన్ని"],
  ["IN", "mein me main pe par lo mida in on में पर पे లో మీద లోపల"],
  ["OF", "ka ki ke का की के యొక్క"],
  ["HAVE", "pas dagara vada pahle pehle already पास पहले దగ్గర దగ్గరే ముందే"],
  ["BE", "hai hain h ho hona honi hone hoga hogi unnadi undi unai है हैं हो होना होनी होने होगा होगी ఉంది ఉన్నాయి"],
  ["JOIN", "aur and or ya mariyu leda lekin magar but kani kaani par* और या लेकिन मगर पर मगर మరియు లేదా కానీ కాని"],
  ["FILL", "evariki evvariki kisi kisiko किसी ఎవరికీ ఎవరికి chala cala bahut bahot sabse kafee बहुत सबसे చాలా అన్నింటికంటే annanu annanukada kada ceppanu bola boli bole kaha kahi बोला बोली कहा कही అన్నాను కదా చెప్పాను ko to toh na bi bhi vala vali vale page option feature section idea bat baat plan part cij chiz bai bhai sir anna andi boss yar yaar please pls plz asalu asal matram matrame kuda gurinci sangati sangathi ani ni nu ki ku tha thi the था थी थे phir fir sirf bas cumma rehne rahne lo le leta leti do de dijiye dena dedo dijie kar karo kardo cey ji haan han hi vagera etc koi kuch ek ok aa dono donon rendu rendo anni sab mujhe muje hume hame humko naku maku hum main usme sab sirf bilkul ekdam ipka inka ika a an the i we my our want को तो भी वाला वाली वाले पेज फीचर ऑप्शन आइडिया बात प्लान चीज फिर सिर्फ बस रहने लो ले लेता लेती लेते लो दो दीजिए दें देना दे करो कर करना करें जी हाँ हां ही कोई कुछ एक दोनों दोनो सभी मुझे हमें मैं हम सब बिल्कुल हूं हूँ हैं जाओ जाइए ని ను కి కు పేజీ ఫీచర్ ఆప్షన్ ఐడియా సంగతి గురించి విషయం మాత్రం మాత్రమే అసలు కూడా ఇక ఇంక ఇంకా అండి సార్ అన్నా నాకు మాకు నేను మేము ఏమీ రెండూ రెండు అన్నీ అని ఒక అస్సలు అంతే"],
];
const EXACT = new Map<string, Kind>(), OPEN: [string, Kind][] = [];
for (const [kind, words] of KINDS) for (const w of words.split(/\s+/)) { const p = plain(w.replace(/\*$/, "")); if (w.endsWith("*")) OPEN.push([p, kind]); else if (!EXACT.has(p)) EXACT.set(p, kind); }
/** "vaste", "oppukunte", "ఒప్పుకుంటేనే": in Telugu the "if" is the end of the verb. */
const IF_END = /(?:.{2}(?:aite|aithe|unte|iste|aste|oste|uste|kunte|inte|pote|cepte|nte|ste)(?:ne|matrame)?|(?:[తట]ే|[తట]ేనే))$/, NOT_IF = /^(?:ante|site|vebsite|website|అంటే|అయితే|vaste?r)$/;
const kindOf = (w: string): Kind => { const p = plain(w); const e = EXACT.get(p); if (e) return e; let best: [string, Kind] | undefined; for (const o of OPEN) if (p.startsWith(o[0]) && (!best || o[0].length > best[0].length)) best = o; if (/.{2}(?:ొద్దు|ొద్దండి|oddu)$/.test(p) && best?.[1] !== "NEG" && best?.[1] !== "KEEP") return "NOADD"; if (/.{3}(?:t?ledu|aledu)$|.{2}(?:ట్లేదు|లేదు)$/.test(p) && best?.[1] !== "UNSURE") return "NEG"; if (best) return best[1]; return IF_END.test(p) && !NOT_IF.test(p) && !/[ei]te$/.test(p.replace(/(?:aite|iste)$/, "")) ? "IF" : "?"; };

/** The features, by name. The first name in the list is what the rules call it. */
export const NAMES: [string, RegExp][] = [
  ["Online booking", /(?:online\s+|table\s+|appointment\s+)?booking|(?:ऑनलाइन\s+|टेबल\s+)?बुकिंग|(?:ఆన్‌?లైన్\s+|టేబుల్\s+)?బుకింగ్/iu],
  ["Online payments", /(?:online\s+)?payments?(?:\s+gateway)?|pay\s?online|(?:ऑनलाइन\s+)?(?:पेमेंट|पेमेन्ट|भुगतान)|(?:ఆన్‌?లైన్\s+)?(?:పేమెంట్(?:స్)?|చెల్లింపు(?:లు)?)/iu],
  ["Contact form", /co(?:n[taec]{2,5}|tac?)t\s+f(?:or|ro)ms?|(?:कॉन्टैक्ट|कांटेक्ट|संपर्क|सम्पर्क)\s+फ[़]?[ॉा]र्म|(?:కాంటాక్ట్|సంప్రదింపు)\s+(?:ఫారం|ఫారమ్|ఫామ్|ఫార్మ్)/iu],
  ["Gallery", /g[ae]ll?[ae]r(?:y|i)|गैल[रे]र?ी|గ్యాలరీ|గాలరీ|గ్యాలెరీ/iu],
  ["User accounts", /log\s?in|sign\s?up|लॉगिन|लॉग\s?इन|लोगिन|లాగిన్|లాగ్\s?ఇన్/iu],
  ["Admin dashboard", /admin(?:\s+(?:panel|dashboard))?|एडमिन(?:\s+(?:पैनल|डैशबोर्ड))?|అడ్మిన్(?:\s+(?:ప్యానెల్|డాష్‌?బోర్డ్))?/iu],
  ["Blog", /blogs?|ब्लॉग|ब्लाग|బ్లాగ్/iu],
  ["Chat", /(?:live\s+)?chat|चैट|చాట్/iu],
  ["Reviews", /reviews?|रिव्यू|రివ్యూ(?:లు|స్)?/iu],
  ["Notifications", /notifications?|नोटिफिकेशन|నోటిఫికేషన్(?:స్|లు)?/iu],
];
interface Tok { /** The word as typed. */ w: string; /** "or" */ or?: boolean; kind: Kind; at: number; end: number; label?: string }
const W = "[\\p{L}\\p{M}\\p{N}₹'’\\u200b-\\u200d]+", TOKENS = new RegExp(`${NAMES.map(([, r], i) => `(?<f${i}>(?<![\\p{L}\\p{M}\\p{N}])(?:${r.source})(?![a-z0-9]))`).join("|")}|(?<w>${W})|(?<c>[,;:–—-])`, "giu");
/** Words that only Hindi or Telugu has. An English sentence is read by the English rules. */
const INDIC = /[\u0900-\u0d7f]|\bna\s+[a-z ]{3,20},?\s+(?:aur\s+)?na\s|\b(?:ayyi|avvali|karke|rahengi|rahenge|hongi|honge|unta+y?i|cha+h?iy?ey?|chaiye|kava+li|undali|hai|hain|na?hi+n?|vaddh?u|voddh?u|ledh?u|karo|karna|kar|dena|dijiye|bhi|mein|aur|lekin|agar|toh|pett(?:u|and\w*|al\w*)|chey\w*|chei\w*|kuda|kani|mariyu|gurinchi|bhai|abhi|baad|ippudu|rakh\w*|lagao|lagana|laga|hata\w*|nikal\w*|te+se\w*|t(?:ee|i)s(?:i|ey)\w*|bina|asalu|matram|avasaram|akkar\w*|adi|usko|dekh(?:te|enge|na)|soch\w*|chudd?h?am|alochi\w*|ke liye|wala|wali|yaar|ippatiki|tarvatha|taruvatha|marchipo\w*|vadile\w*|chh?od\w*|kachi+tanga|tappani\w*|anukunn\w*)\b/iu;
/** "Customers login kare toh …": how the site works, not whether it is wanted. */
const PEOPLE = /बच्चे|छात्र|स्टूडेंट|मरीज़|मरीज|విద్యార్థ|స్టూడెంట్|పేషెంట్|పిల్లలు|\b(?:customers?|users?|visitors?|guests?|patients?|students?|parents?|members?|log|grahak)\b|ग्राहक|यूज़र|यूजर|कस्टमर|लोग|మెంబర్|కస్టమర్|యూజర్/iu;

function tokens(s: string, from: number): Tok[] {
  const ts = [...s.matchAll(TOKENS)].map((m): Tok => {
    const g = m.groups!, w = m[0].replace(/[\u200b-\u200d]/g, ""), at = from + m.index!, end = at + m[0].length, f = NAMES.findIndex((_, i) => g["f" + i] !== undefined);
    if (f >= 0) return { w, kind: "F", at, end, label: NAMES[f][0] };
    return { w, kind: g.c ? "JOIN" : kindOf(m[0]), at, end, or: /^(?:ya|or|leda|या|లేదా|లేక)$/i.test(m[0]) };
  });
  // "Haan bole toh", "मान जाएँ तो": after a verb this small word is an "if". After the thing itself it only leans on it.
  const is = (t: Tok | undefined, re: RegExp) => !!t && re.test(s.slice(t.at - from, t.end - from));
  // "Partner sare ante", "ok ante": if they agree.
  return ts.map((t, i) => (i > 0 && /^(?:ante|anthe|అంటే)$/i.test(t.w) && /^(?:ok|okay|okey|sare|sari|avunu|haa?|yes|సరే|ఓకే|ఓకె|అవును)$/i.test(ts[i - 1].w) ? { ...t, kind: "IF" } : is(t, /^(?:r[ae]h?ne|रहने)$/i) && is(ts[i + 1], /^(?:do|de|den|dijiye|dena|दो|दे|दें|दीजिए|दीजिये|देना)$/i) ? { ...t, kind: "REMOVE" } : i > 0 && ts[i - 1].kind === "F" && /^(?:tho|తో)$/i.test(t.w) ? { ...t, kind: "WANT" } : i > 0 && /^(?:toh?|तो)$/i.test(s.slice(t.at - from, t.end - from)) && ["?", "BE", "PRON"].includes(ts[i - 1].kind) ? { ...t, kind: "IF" } : t));
}
/** What the words after a feature say about it. The second part is the last word that counted. */
function after(ts: Tok[], i: number): { v?: Verdict; end: number; sure?: boolean } {
  const seen: Kind[] = []; let end = ts[i].end, unknown = 0, of = false, list = false;
  const signal = (k: Kind) => !["FILL", "?", "OF", "JOIN", "F", "PRON", "IN", "BE", "NOW", "HAVE"].includes(k);
  for (let j = i + 1; j < ts.length; j++) {
    const t = ts[j], got = seen.some(signal);
    if (t.kind === "F") { if (got || unknown) break; list = true; continue; }
    if (t.kind === "JOIN") {
      if (!got && !unknown) { if (ts[j].w.length === 1 && ts[j + 1]?.kind === "?" && !ts.slice(j + 1).some(x => x.kind === "F")) break; continue; }
      // "Pehle nahi chahiye tha, ab chahiye": the same thing again, without its name.
      const rest = ts.slice(j + 1), stop = rest.findIndex(x => x.kind === "F" || x.kind === "JOIN"), part = stop < 0 ? rest : rest.slice(0, stop);
      // "… lagana hai, lekin charges dekh ke batata hu", "… or not": what follows takes the certainty away again.
      if (got && !part.some(x => signal(x.kind) && ["NEG", "REMOVE", "NOADD", "WANT"].includes(x.kind)) && part.some(x => x.kind === "UNSURE" || x.kind === "IF")) seen.push("UNSURE");
      if (got && part.length < 6 && part[0]?.kind === "NEG" && ts[j].or) seen.push("UNSURE");
      // "Blog socha tha par nahi chahiye": thought about, and then dropped.
      if (seen.includes("UNSURE") && !seen.some(k => signal(k) && k !== "UNSURE") && part.length < 5 && part.some(x => ["NEG", "NOADD", "REMOVE"].includes(x.kind)) && !part.some(x => ["?", "IF", "UNSURE", "LATER", "KEEP", "NOW", "F"].includes(x.kind)) && /^(?:par|pe|lekin|magar|kani|kaani|but|पर|लेकिन|मगर|కానీ|కాని)$/iu.test(t.w)) return { v: "no", end: part[part.length - 1].end, sure: true };
      // "Chat chahiye bola tha, wo cancel": the same thing again, as "that".
      if (stop < 0 && got && part[0]?.kind === "PRON" && part.length < 5 && part.some(x => ["REMOVE", "NOADD", "NEG"].includes(x.kind)) && !part.some(x => ["KEEP", "IF", "UNSURE", "?"].includes(x.kind)) && !(part.some(x => x.kind === "NEG") && part.some(x => x.kind === "REMOVE"))) return { v: "no", end: part[part.length - 1].end, sure: true };
      // "Pehle mana ki thi, ab kar do": now they want it.
      if (stop < 0 && part[0]?.kind === "NOW" && part.length < 5 && got && /^(?:kar|karo|kardo|कर|करो|laga|lagao|लगा|लगाओ|daal|dal|डाल|rakh|rakho|रख|रखो|bana|banao|बना|बनाओ|jod|jodo|जोड़|pett\w*|పెట్ట.*|chey\w*|చేయ.*|చెయ్య.*)$/iu.test(part[1]?.w ?? "") && !part.some(x => ["NEG", "NOADD", "REMOVE", "?", "UNSURE", "IF"].includes(x.kind))) return { v: "yes", end: part[part.length - 1].end, sure: true };
      if (stop < 0 && part[0]?.kind === "NOW" && part.length < 5 && part.some(x => signal(x.kind)) && !part.some(x => x.kind === "?") && !seen.includes("LATER")) { seen.length = 0; unknown = 0; for (const x of part.slice(1)) { seen.push(x.kind); end = x.end; } }
      break;
    }
    // "Gallery mein purani photos nahi chahiye" is about the photos.
    if (t.kind === "IN" && j === i + 1) return { end };
    if (of && t.kind === "?" && !/^(?:scene|sin|matter|mamla|maamla|case|idea|plan|topic|सीन|मामला|आइडिया|प्लान)$/iu.test(t.w)) return { end };
    // A second wish without a comma: "… chahiye blog …" was cut above, "… chahiye rang lal" is cut here.
    if (t.kind === "?" && got) break;
    of = t.kind === "OF"; if (t.kind === "?") unknown++; seen.push(t.kind); if (signal(t.kind)) end = t.end;
  }
  const has = (...k: Kind[]) => seen.some(x => k.includes(x)), v = (x?: Verdict) => ({ v: x, end, sure: !unknown });
  if (has("KEEP") || (has("NEG") && has("REMOVE") && !has("NEED"))) return { v: "yes", end, sure: true };
  if (has("ENOUGH") && !has("NEG")) return v("yes");
  if (has("IF")) return v("if");
  // "Abhi kuch pakka nahi hai", "inka final kaaledu": nothing is decided. "Doosre phase mein dekhenge": later.
  if (has("NEG") && ts.slice(i + 1).some((t, k, all) => t.end <= end && /^(?:pakk?a|pakki|tay|fix|final|decided?|sure|confirm(?:ed)?|पक्का|पक्की|तय|फिक्स|फ़ाइनल|फाइनल|ఫిక్స్|ఫైనల్|ఖరారు|పక్కా)$/iu.test(t.w) && all.slice(k + 1, k + 4).some(x => x.kind === "NEG"))) return v("unsure");
  if (has("LATER") && has("UNSURE") && ts.slice(i + 1).every(t => t.kind !== "UNSURE" || /^(?:chud+h?am|chudd?haam|dekh(?:te|enge|ein|ainge|lenge)|sochenge|matlad\S*|చూద్దాం|దేఖ\S*|देखेंगे|देखते|सोचेंगे)$/iu.test(t.w))) return v("later");
  if (has("UNSURE") && has("NEG", "NOADD") && !unknown) { const all = ts.slice(i + 1).filter(t => t.end <= end), k = all.findIndex(t => /^(?:par|pe|पर)$/iu.test(t.w)); if (k > 0 && !all.slice(0, k).some(t => t.kind === "NEG") && !all.slice(k + 1).some(t => t.kind === "UNSURE" || t.kind === "LATER" || t.kind === "NOW") && all.slice(k + 1).some(t => t.kind === "NEG" || t.kind === "NOADD")) return v("no"); }
  if (has("UNSURE")) return v("unsure");
  if (has("BACK")) return v(has("WANT") ? "yes" : has("NEG") ? undefined : "no");
  if (has("LATER") || (has("NOW") && has("NEG", "NOADD") )) return v("later");
  if (has("WITHOUT")) return v(has("NEG") ? undefined : unknown > 1 ? "unsure" : "no");
  if (has("NOADD", "REMOVE") || (has("NEG") && has("WANT", "NEED"))) return v(unknown > 1 ? "unsure" : "no");
  // "Blog nahi hai", "maa daggara blog ledu": they have none. That is not the same as not wanting one.
  if (has("NEG")) return v(has("HAVE", "BE") || unknown ? "unsure" : "no");
  if (has("WANT")) return v(unknown > 2 ? undefined : "yes");
  // "Blog naannagaarini adigi cheptaanu": something is said about it, and none of it is a wish.
  return list || !unknown ? { end } : v("unsure");
}
/** "Nahi chahiye login", "hata do blog", "bina login ke": the words stand in front, and no other feature owns them. */
function before(ts: Tok[], i: number): Verdict | undefined {
  if (ts[i - 1]?.kind === "WITHOUT") return ts.slice(i + 1).some(t => t.kind === "NEG") ? undefined : "no";
  let j = i - 1; const seen: Kind[] = []; while (j >= 0 && ts[j].kind !== "JOIN" && ts[j].kind !== "F") { seen.push(ts[j].kind); j--; }
  if (j >= 0 && ts[j].kind === "F") return;
  const next = ts[i + 1]?.kind, has = (k: Kind) => seen.includes(k); if (seen.includes("?") && (has("NEG") || has("REMOVE")) && !has("IF") && (!next || next === "OF" || next === "FILL" || next === "JOIN")) return "unsure";
  if (seen.includes("?") || has("IF") || (next && next !== "JOIN" && next !== "FILL" && next !== "BE")) return;
  if (has("NEG") && has("REMOVE")) return "yes";
  // "Ab daalna hai blog": now they want it.
  if (has("NOW") && has("WANT") && seen.every(k => ["NOW", "WANT", "BE", "FILL"].includes(k)) && !next) return "yes";
  return (has("NEG") && has("WANT")) || has("REMOVE") ? "no" : undefined;
}
const ENGLISH = new Set("it that them this now later next phase maybe optional decide discuss confusion confused fence if once when unless need needs add added adding include includes must remove removed drop cancel cancelled delete skip scrap without currently enough already must doubt tab tabs mana data part unless later".split(" ").map(plain));
/** A word that only the Hindi or Telugu lists know. */
const indic = (s: string) => (s.match(/[a-z]{4,}/gi) ?? []).some(w => { const p = plain(w); return !ENGLISH.has(p) && p.length > 3 && !["?", "FILL", "IN", "OF", "BE", "JOIN", "HAVE", "PRON", "IF"].includes(kindOf(w)) && !/^(?:cancel|remove|confus|must|rak|pet|bak|dal|sam|laga?n)/.test(p); });
/** "Blog: no. Gallery: yes": a list with an answer behind each name. */
const TICK = /^(?:\s*(?:[:=–—-]|\?)\s*|\s+(?=stays?|remains?|matters|is (?:the )?(?:main|most|very|important|key)|of course|definitely|for sure|but no\s*(?:[.!,;\n]|$)))(stays?|remains?|matters(?: most)?(?! less| little)|is (?:the )?(?:main thing|main part|most important|very important|important|key)|of course|definitely|for sure|but no(?=\s*(?:[.!,;\n]|$))|no|nope|nahi|nahin|vadd?h?u|नहीं|వద్దు|yes|yep|haan|ha|avunu|हाँ|हां|అవును|maybe|later|not sure|not now)(?![\p{L}\p{M}])/iu;
/** What the client decided about each feature, in the order it was said. Only the last word about each one is returned. */
export function verdicts(text: string): Said[] {
  const last = new Map<string, Said>(); let near: string[] = [];
  for (const m of text.matchAll(/[^.?!।\n]+/g)) {
    // "… aur kuch nahi": nothing else. That "no" is not about what was just named.
    const s = m[0].slice(0, 600).replace(/\s(?:ka|का)\s+(?:naam|नाम)(?:\s+(?:bhi|भी))?(?=\s+(?:mat|मत|na|ना|न)\s)/giu, x => " ".repeat(x.length)).replace(/(?<![\p{L}\p{M}])(?:customers?|users?|clients?|grahako?n?|logo?n?|ग्राहकों|कस्टमर्स?|यूज़र्स?|लोगों|కస్టమర్ల?|యూజర్ల?)\s*(?:ke\s+liye|ki|ko|ku|kosam|के\s+लिए|को|కి|కు|కోసం)(?![\p{L}\p{M}])/giu, x => " ".repeat(x.length)).replace(/\s(?:ke\s+(?:alawa|siva|sivay)|के\s+(?:अलावा|सिवा|सिवाय)|tappa|thappa|తప్ప)\s+(?:(?:aur|और)\s+)?(?:kuchh?|कुछ|inkemi|inkem|inka\s+emi|emi|ఇంకేమీ|ఇంకేం|ఏమీ)\s+(?:nahi\w*|नहीं|vadd?h?u|వద్దు|akkarledu|అక్కర్లేదు)(?:\s+(?:chahiye|चाहिए))?/giu, x => " chahiye".padEnd(x.length)).replace(/(?:(?:,\s*|\s)(?:aur|or|inka|और|ఇంకా)\s+(?:kuch|kuchh|em[iu]|कुछ|ఏమీ|ఏం)|(?:,\s*|\s)(?:inkemi|inkemee|ఇంకేమీ|ఇంకేం))\s+(?:nahi\w*|nahin|नहीं|vadd?h?u|వద్దు|akkarledu|అక్కర్లేదు)(?:\s+(?:chahiye|चाहिए))?/giu, x => " ".repeat(x.length)); if (!INDIC.test(s) && !indic(s)) { near = tokens(s, m.index!).filter(t => t.label).map(t => t.label!); if (near.length) for (const l of near) last.delete(l); continue; }
    // "Contact form ke alawa kuch nahi chahiye": just the contact form.
    const ts = tokens(s, m.index!), fs = ts.map((t, i) => (t.kind === "F" ? i : -1)).filter(i => i >= 0);
    // "Jisme gallery ho", "a site in which there is a gallery": wanted.
    if (/\b(?:jisme|jismein|jisse|jis\s+me(?:in)?)\b|जिसमें|जिसमे|जिस\s+में/iu.test(s)) for (const i of fs) if (/^(?:ho|hona|हो)$/iu.test(ts[i + 1]?.w ?? "")) ts[i + 1].kind = "WANT";
    if (!fs.length) {
      // "Usko rehne do", "adi vaddu": about the thing just named. With two of them nobody can say which.
      const has = (k: Kind) => ts.some(t => t.kind === k), odd = ts.filter(t => t.kind === "?").length;
      if (near.length && ts.length <= 9 && odd <= 1 && !has("IF") && !has("UNSURE") && (has("PRON") ? has("NEG") || has("NOADD") || has("REMOVE") || /रहने\s+(?:दो|दीजिए|दें)|\br[ea]hne\s+d/i.test(s) : has("REMOVE") && !has("NEG")) && !has("KEEP") && !(has("NEG") && has("REMOVE"))) {
        const l = near[near.length - 1], a = m.index! + s.length - s.trimStart().length; last.set(l, { label: l, verdict: near.length > 1 ? "unsure" : "no", at: a, len: s.trim().length, from: last.get(l)?.from ?? a });
      }
      continue;
    }
    // "Agar …", "jab …" at the start holds for everything up to the first comma after a wish.
    const lead = ts.findIndex(t => t.kind === "IF");
    // "Blog hatao, gallery rehne do": next to a thing that goes, "let it be" means that it stays.
    if (fs.length > 1 && ts.some(t => t.kind === "REMOVE" && !/^(?:r[ae]h?ne|रहने)$/iu.test(t.w))) for (const t of ts) if (/^(?:r[ae]h?ne|रहने)$/iu.test(t.w) && t.kind === "REMOVE") t.kind = "KEEP";
    // "Na blog, na chat": neither of them.
    const na = fs.filter(i => /^(?:na|ना|न)$/iu.test(ts[i - 1]?.w ?? "")); if (na.length > 1) { for (const i of na) last.set(ts[i].label!, { label: ts[i].label!, verdict: "no", at: ts[i - 1].at, len: ts[i].end - ts[i - 1].at, from: ts[i].at, sure: true }); fs.splice(0, fs.length, ...fs.filter(i => !na.includes(i))); }
    for (const i of fs) {
      const a = after(ts, i), b = before(ts, i);
      // "Abhi sirf gallery, login agle mahine": the word for now belongs to the first one, "later" to the other.
      const cut = ts.findIndex((t, j) => j > i && t.kind === "JOIN"), front = ts.slice(ts.slice(0, i).reduce((n, t, j) => (t.kind === "JOIN" ? j + 1 : n), 0), i);
      if (cut > 0 && !ts[cut].or && ts.slice(i + 1, cut).every(t => ["FILL", "ENOUGH", "NOW"].includes(t.kind)) && front.length < 4 && front.every(t => ["NOW", "FILL", "HAVE", "?"].includes(t.kind)) && [...front, ...ts.slice(i + 1, cut)].some(t => /^(?:abhi|ab|pehle|pahle|mundu|munduga|modata|modati?ga|ippudu|filha+l|अभी|पहले|फिलहाल|ముందు|ముందుగా|ఇప్పుడు|మొదట|మొదటగా)$/iu.test(t.w)) && ts.slice(cut).some(t => t.kind === "F" && t.label !== ts[i].label) && ts.slice(cut).some(t => t.kind === "LATER") && !ts.slice(cut).some(t => t.kind === "WITHOUT")) { last.set(ts[i].label!, { label: ts[i].label!, verdict: "yes", at: ts[i].at, len: ts[i].end - ts[i].at, from: ts[i].at, sure: true }); continue; }
      const early = lead >= 0 && lead < i && lead < fs[0] && !ts.slice(lead, i).some(t => ["WANT", "NEG", "REMOVE", "NOADD", "ENOUGH"].includes(t.kind)) ? "if" as Verdict : undefined;
      // "Chat nahi, bas contact form": only this one.
      let o = i - 1; while (o > 0 && (ts[o].kind === "JOIN" || ts[o].kind === "F")) o--;
      const only = !a.v && i > 0 && /^(?:bas|sirf|only|keval|बस|सिर्फ़?|केवल)$/iu.test(ts[o]?.w ?? "") && (!ts[i + 1] || ["JOIN", "FILL"].includes(ts[i + 1].kind));
      // "Students login karke notes dekhenge": they log in, so the site has a login.
      const uses = ts[i].label === "User accounts" && PEOPLE.test(s) && /^\s*(?:karke|kar\s+ke|karenge|ayyi|ayi|avvali|avtaru|करके|कर\s+के|करेंगे|అయ్యి|అయి|అవ్వాలి|అవుతారు)(?![\p{L}\p{M}])/iu.test(text.slice(ts[i].end)) && !ts.some(t => ["NEG", "NOADD", "REMOVE", "IF", "LATER", "WITHOUT"].includes(t.kind));
      if (uses) { last.set("User accounts", { label: "User accounts", verdict: "yes", at: ts[i].at, len: ts[i].end - ts[i].at, from: ts[i].at, sure: true }); continue; }
      // Not a sentence of its own, but the wish goes on: "Gallery bhi", "booking chahiye aur doctors ki gallery", "gallery mein photos rahengi".
      const calm = !ts.some(t => ["NEG", "NOADD", "REMOVE", "IF", "UNSURE", "LATER", "WITHOUT", "BACK"].includes(t.kind)), tail = ts.slice(i + 1), now = last.get(ts[i].label!)?.verdict;
      const goes = !a.v && calm && !/\?/.test(text[m.index! + m[0].length] ?? "") && (now === undefined || now === "yes") && (
        (i <= 1 && tail.length === 1 && /^(?:bhi|kuda|kooda|भी|కూడా)$/iu.test(tail[0].w) && /cha+h?iy?e|kava+li|undali|चाहिए|కావాలి|ఉండాలి|\bsite\b|website|वेबसाइट|వెబ్/iu.test(text.slice(0, m.index!)))
        || (tail.every(t => t.kind === "FILL") && fs[0] < i && ts.slice(fs[0], i).some(t => t.kind === "WANT" || t.kind === "KEEP") && ts.slice(fs[0], i).some(t => t.kind === "JOIN"))
        || (tail[0]?.kind === "IN" && /(?:rahengi|rahenge|hongi|honge|lagani|lagane|dalni|dalne|unta+y?i|vuntayi|undali|pettali|रहेंगी|रहेंगे|होंगी|होंगे|लगानी|लगाने|डालनी|डालने|ఉంటాయి|ఉండాలి|పెట్టాలి)\s*$/iu.test(s)));
      // "Ippudu gallery matrame", after another thing was put off: this one is for now.
      if (!a.v && !b && !early && i > 0 && /^(?:abhi|ab|ippudu|filha+l|अभी|अब|फिलहाल|ఇప్పుడు)$/iu.test(ts[i - 1].w) && tail.length && /^(?:hi|matram|matrame|only|bas|ही|మాత్రం|మాత్రమే)$/iu.test(tail[0].w) && tail.every(t => ["FILL", "ENOUGH", "BE"].includes(t.kind)) && !ts.slice(i).some(t => ["NEG", "NOADD", "REMOVE", "UNSURE", "IF"].includes(t.kind))) { last.set(ts[i].label!, { label: ts[i].label!, verdict: "yes", at: ts[i].at, len: ts[i].end - ts[i].at, from: ts[i].at, sure: true }); continue; }
      // "Login gurinchi kachitanga cheppalenu": they cannot say yet.
      if (a.v === "yes" && /(?:cheppalen?|cheppaleka|చెప్పలే)|\b(?:nahi+n?|nai)\s+(?:keh|kah|bata|bol)\s+sak|नहीं\s+(?:कह|बता|बोल)\s+सक|(?:कह|बता|बोल)\s+नहीं\s+सक/iu.test(text.slice(ts[i].at, m.index! + m[0].length))) { last.set(ts[i].label!, { label: ts[i].label!, verdict: "unsure", at: ts[i].at, len: m.index! + s.trimEnd().length - ts[i].at, from: ts[i].at, sure: false }); continue; }
      const v = early ?? b ?? (only || goes ? "yes" as Verdict : a.v); if ((!v || v === "if" || (v === "unsure" && ts[i + 1]?.kind !== "UNSURE")) && PEOPLE.test(s)) { last.delete(ts[i].label!); continue; } // how the site works: the other rules decide
      if (!v) continue;
      const at = early ? ts[lead].at : ts[i].at; last.set(ts[i].label!, { label: ts[i].label!, verdict: v, at, len: Math.max(a.end, ts[i].end) - at, from: ts[i].at, sure: !early && (b ? b === "yes" : only || a.sure) });
    }
    near = [...new Set(fs.map(i => ts[i].label!))];
  }
  for (const [label, re] of NAMES) for (const m of text.matchAll(new RegExp(`(?<![\\p{L}\\p{M}])(?:${re.source})`, "giu"))) {
    const end = m.index! + m[0].length, a = text.slice(end, end + 24).match(TICK); if (!a || (last.get(label)?.at ?? -1) > m.index!) continue;
    last.set(label, { label, verdict: /^but no/i.test(a[1]) ? "no" : /^(?:of course|def|for sure|y|h|av|stay|remain|matter|is|हा|అవ)/i.test(a[1]) ? "yes" : /maybe|sure/i.test(a[1]) ? "unsure" : /later|now/i.test(a[1]) ? "later" : "no", at: m.index!, len: m[0].length + a[0].length, from: m.index!, sure: true });
  }
  // "Skip chat.", "No reviews.": nothing else stands in that part of an English sentence.
  for (const [label, re] of NAMES) for (const m of text.matchAll(new RegExp(`(?:^|[.?!\\n,;]\\s*|\\b(?:and|but)\\s+)(?:please\\s+)?(?:skip|drop|remove|cut|forget|scrap|ditch|no)\\s+(?:the\\s+|any\\s+)?(?:${re.source})(?:\\s+(?:page|section|part|option|feature|please))*\\s*(?=$|[.!,;\\n]|and\\b|but\\b)`, "giu"))) { if ((last.get(label)?.at ?? -1) > m.index! || /^\W*(?:(?:sorry|no|wait|actually|oh|hmm)\W+)*(?:keep|leave|add) (?:it|that)\b/i.test(text.slice(m.index! + m[0].length))) continue; last.set(label, { label, verdict: "no", at: m.index!, len: m[0].trimEnd().length, from: m.index!, sure: true }); }
  // "No login, only a gallery on the website"
  for (const [label, re] of NAMES) for (const m of text.matchAll(new RegExp(`(?:^|[.?!\\n,;]\\s*|\\bbut\\s+)(?:only|just)\\s+(?:an?\\s+|the\\s+)?(?:${re.source})\\s*(?=$|[.!,;\\n]|on\\b|for\\b|please\\b)`, "giu"))) if (!last.has(label)) last.set(label, { label, verdict: "yes", at: m.index!, len: m[0].trimEnd().length, from: m.index!, sure: true });
  // "Swap the blog for a gallery": one goes, the other comes.
  const names = NAMES.map(([, re]) => `(${re.source})`).join("|");
  for (const m of text.matchAll(new RegExp(`\\b(?:swap|replace|trade|switch)\\s+(?:out\\s+)?(?:the\\s+|our\\s+|that\\s+)?(?:${names})\\s+(?:section\\s+|page\\s+)?(?:for|with|to)\\s+(?:an?\\s+|the\\s+)?(?:photo\\s+)?(?:${names})`, "giu"))) {
    const which = m.slice(1).map((g, i) => (g ? i : -1)).filter(i => i >= 0), [a, b] = [which.find(i => i < NAMES.length), which.find(i => i >= NAMES.length)]; if (a === undefined || b === undefined) continue;
    const put = (i: number, verdict: Verdict) => last.set(NAMES[i][0], { label: NAMES[i][0], verdict, at: m.index!, len: m[0].length, from: m.index!, sure: true }); put(a, "no"); put(b - NAMES.length, "yes");
  }
  return [...last.values()];
}
