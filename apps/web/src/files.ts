import { API_URL } from "./api";
import { apart, APART_FILE } from "./apart";
import { pictureOk } from "./voiceOk";

export const FILES = "application/pdf,image/png,image/jpeg,image/webp,.pdf,.png,.jpg,.jpeg,.webp";
export type Read = { text: string; /** AI read it, so it can be wrong. */ ai: boolean; cut: boolean; /** Pages that are only a picture were left out. */ missed?: boolean } | { error: string };
const MOST = 10_000_000, SIDE = 2000;

/** Large photos are made smaller here, so they arrive faster. The place and the camera details in them are left behind. */
async function smaller(f: File): Promise<Blob> {
  const img = await createImageBitmap(f, { imageOrientation: "from-image" }), k = Math.min(1, SIDE / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  const x = c.getContext("2d")!; x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); img.close();
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error("no picture"))), "image/jpeg", 0.9));
}

/** Ends after two minutes, or when the user stops it. */
export const untilStopped = (stop?: AbortSignal) => { const t = AbortSignal.timeout(120000); return stop ? (typeof AbortSignal.any === "function" ? AbortSignal.any([t, stop]) : stop) : t; };

async function send(b: Blob, ai: boolean, stop?: AbortSignal): Promise<{ text: string; scan: boolean; cut: boolean; provider: string } | { error: string }> {
  try {
    const fd = new FormData(); fd.append("file", b, "file");
    const r = await fetch(API_URL + "/read" + (ai ? "?ai=1" : ""), { method: "POST", body: fd, signal: untilStopped(stop) }), d = await r.json().catch(() => null);
    return r.ok && d ? d : { error: typeof d?.detail === "string" ? d.detail : "That file could not be read." };
  } catch { return { error: "Could not reach the BriefReady server. Paste the text instead." }; }
}

/** The text in a PDF, a photo or a screenshot. The AI is only used when there is no real text in the file, and only after a yes. */
export async function readFile(f: File, stop?: AbortSignal): Promise<Read> {
  if (apart()) return { error: APART_FILE };
  if (!API_URL) return { error: "Reading files needs the BriefReady server. Paste the text instead." };
  if (/\.(?:docx?|xlsx?|pptx?)$/i.test(f.name)) return { error: "Save that file as a PDF first, or paste the text." };
  const pdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name); let b: Blob = f;
  if (pdf) {
    if (f.size > MOST) return { error: "This file is over 10 MB." };
    const r = await send(f, false, stop); if ("error" in r) return r;
    if (!r.scan) return r.text.trim() ? { text: r.text, ai: false, cut: r.cut } : { error: "No text was found in this file." };
    if (!(await pictureOk())) return r.text.trim() ? { text: r.text, ai: false, cut: r.cut, missed: true } : { error: "The file was not sent." };
  } else {
    try { b = await smaller(f); } catch { return { error: "This picture could not be opened. Use PNG, JPG or WebP." }; }
    if (stop?.aborted) return { error: "Stopped." };
    if (!(await pictureOk())) return { error: "The file was not sent." };
  }
  const r = await send(b, true, stop); if ("error" in r) return r;
  return r.text.trim() ? { text: r.text, ai: true, cut: r.cut } : { error: "No text was found in this file." };
}

/** From a chat that was read as "Client:" and "Me:", only what the client wrote. Any other text stays as it is. */
export function fromClient(text: string): string {
  if (!/^Client:/m.test(text)) return text;
  let on = false; return text.split("\n").flatMap(l => { const m = l.match(/^(Client|Me):\s?(.*)$/); if (m) { on = m[1] === "Client"; return on ? [m[2]] : []; } return on ? [l] : []; }).join("\n").trim();
}
