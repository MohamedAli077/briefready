import { TYPES } from "./analyze";

const TYPE_LABEL: Record<string, string> = Object.fromEntries(TYPES.map(([k, l]) => [k, l]));
const WHAT: Record<string, string> = { website: "website", ecommerce: "online store", restaurant: "website", logo: "logo", app: "app", ml: "ML project", video: "video", marketing: "social media", content: "content" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const NO_NAME = /^(?:Looking|Interested|Planning|Starting|Running|Trying|Writing|Building|Opening|Based|Happy|Sorry|Sure|Not|The|Just|Also|Very|Really|Here|From|Ready|New|Working|Owner|Good|Busy|Free|Indian|Hindu|Muslim|Christian|January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/;
/** "Hi, I am Farah from Pune": the name a client gives in a message without a chat around it. */
export function nameIn(text: string): string | undefined {
  const m = text.slice(0, 400).match(/(?:^|[\s,.!-])(?:[Ii] am|[Ii]['’]m|[Mm]y name is|[Tt]his is|[Mm]yself|[Mm]era naam|[Nn]aa? peru)\s+([A-Z][a-z]{2,14})(?=\s*(?:[,.!\n]|$|from\b|and\b|here\b|hai\b|\(|-))/);
  return m && !NO_NAME.test(m[1]) ? m[1] : undefined;
}

const PLAIN = /^(?:new|old|simple|nice|good|great|best|better|small|big|large|full|basic|complete|modern|clean|cool|professional|proper|normal|static|dynamic|single|multi|page|pages|web|mobile|android|ios|iphone|hybrid|responsive|personal|business|company|official|own|first|second|other|another|current|existing|cheap|quick|fast|beautiful|attractive|premium|custom|working|live|demo|test|similar|same|whole|entire|decent|short|long|few|online)$/i;
/** A short, human project name: "Clothing store · online store", "Bakery · logo". Falls back to the project type. */
export function projectName(text: string, type: string, client: string | undefined = nameIn(text)): string {
  const what = WHAT[type] ?? "project";
  const biz = text.match(/\b(?:my|our|apni|hamari|mera|meri)\s+((?:[a-z]+\s){0,2}?(?:store|shop|dukaan|restaurant|cafe|café|bakery|salon|clinic|gym|school|startup|company|business|brand|boutique|hotel|agency|firm|kitchen|studio))\b/i)?.[1]
    ?? text.match(/\b(?:run|own|have|manage)\s+(?:a|an)\s+((?:[a-z]+\s){0,2}?(?:store|shop|restaurant|cafe|bakery|salon|clinic|gym|startup|company|business|brand|boutique|hotel|agency|studio))\b/i)?.[1]
    ?? text.match(/\bfor\s+(?:a|an|the)\s+((?:[a-z]+\s){0,2}?(?:store|shop|restaurant|cafe|bakery|salon|clinic|gym|startup|company|brand))\b/i)?.[1]
    ?? text.match(/\b(?:a|an)\s+((?:[a-z]+\s){0,1}?(?:restaurant|cafe|bakery|salon|clinic|gym|hotel|boutique|school))\s+(?:website|site|app|logo|page)\b/i)?.[1];
  const subject = biz ? cap(biz.replace(/\bke liye\b/i, "").trim()) : "";
  if (client && subject) return `${client} · ${subject.toLowerCase()}`;
  if (client) return `${client} · ${what}`;
  if (subject) return `${subject} · ${what}`;
  // "Need a pottery website": the word before it tells two new projects apart.
  const word = text.match(/\b(?:a|an|my|our)\s+([a-z]{3,14})\s+(?:website|web ?site|site|app|logo|online store)\b/i)?.[1] ?? text.match(/\b(cafe|bakery|salon|clinic|gym|hotel|restaurant|boutique|school|shop|store|pottery|jewellery|saree|temple|yoga|dance|travel|wedding)\s+(?:ka\s+|ki\s+|ke liye\s+)?(?:website|site|app|logo)\b/i)?.[1];
  if (word && !PLAIN.test(word)) return `${cap(word.toLowerCase())} · ${what}`;
  return `New ${TYPE_LABEL[type]?.toLowerCase() ?? "project"}`;
}

/** True when a saved name is really the start of the message (older projects), so the UI should show a better one. */
export const looksLikeSentence = (name: string) => name.length > 30 || /^(hi|hello|hey|i |i'm|we |bhai|build|please|need|looking)/i.test(name.trim()) || /\d{1,2}\/\d{1,2}\/\d{2,4}/.test(name);
