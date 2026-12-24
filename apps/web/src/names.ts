import { TYPES } from "./analyze";

const TYPE_LABEL: Record<string, string> = Object.fromEntries(TYPES.map(([k, l]) => [k, l]));
const WHAT: Record<string, string> = { website: "website", ecommerce: "online store", restaurant: "website", logo: "logo", app: "app", ml: "ML project", video: "video", marketing: "social media", content: "content" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A short, human project name: "Clothing store · online store", "Bakery · logo". Falls back to the project type. */
export function projectName(text: string, type: string, client?: string): string {
  const what = WHAT[type] ?? "project";
  const biz = text.match(/\b(?:my|our|apni|hamari|mera|meri)\s+((?:[a-z]+\s){0,2}?(?:store|shop|dukaan|restaurant|cafe|café|bakery|salon|clinic|gym|school|startup|company|business|brand|boutique|hotel|agency|firm|kitchen|studio))\b/i)?.[1]
    ?? text.match(/\b(?:run|own|have|manage)\s+(?:a|an)\s+((?:[a-z]+\s){0,2}?(?:store|shop|restaurant|cafe|bakery|salon|clinic|gym|startup|company|business|brand|boutique|hotel|agency|studio))\b/i)?.[1]
    ?? text.match(/\bfor\s+(?:a|an|the)\s+((?:[a-z]+\s){0,2}?(?:store|shop|restaurant|cafe|bakery|salon|clinic|gym|startup|company|brand))\b/i)?.[1]
    ?? text.match(/\b(?:a|an)\s+((?:[a-z]+\s){0,1}?(?:restaurant|cafe|bakery|salon|clinic|gym|hotel|boutique|school))\s+(?:website|site|app|logo|page)\b/i)?.[1];
  const subject = biz ? cap(biz.replace(/\bke liye\b/i, "").trim()) : "";
  if (client && subject) return `${client} · ${subject.toLowerCase()}`;
  if (client) return `${client} · ${what}`;
  if (subject) return `${subject} · ${what}`;
  return `New ${TYPE_LABEL[type]?.toLowerCase() ?? "project"}`;
}

/** True when a saved name is really the start of the message (older projects), so the UI should show a better one. */
export const looksLikeSentence = (name: string) => name.length > 30 || /^(hi|hello|hey|i |i'm|we |bhai|build|please|need|looking)/i.test(name.trim()) || /\d{1,2}\/\d{1,2}\/\d{2,4}/.test(name);
