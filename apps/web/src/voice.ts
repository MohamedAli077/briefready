import { unzipSync, strFromU8 } from "fflate";
import { API_URL } from "./api";
import { apart, APART_FILE } from "./apart";
import { AUDIO_EXT, audioFiles, insertTranscripts } from "./chat";
import { untilStopped } from "./files";
import { voiceOk } from "./voiceOk";

/** Sends one audio file to the API for transcription. Returns null when the AI service is not available. */
export async function transcribe(file: Blob, name: string, stop?: AbortSignal): Promise<{ text: string } | { error: string }> {
  if (apart()) return { error: APART_FILE };
  if (!API_URL) return { error: "Voice notes need the AI service. Start the API with GEMINI_API_KEY, or use Dictate while you play the note." };
  if (!(await voiceOk())) return { error: "The recording was not sent." };
  try {
    const fd = new FormData(); fd.append("file", file, name);
    const r = await fetch(API_URL + "/transcribe", { method: "POST", body: fd, signal: untilStopped(stop) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) return { error: (d as { detail?: string }).detail ?? "Transcription failed." };
    return { text: String((d as { text?: string }).text ?? "").trim() };
  } catch { return { error: "Could not reach the AI service." }; }
}

/**
 * Reads a WhatsApp export: a .txt, or a .zip exported "with media". Voice notes in the zip
 * are transcribed (when the AI service is running) and put back into the chat in place.
 */
export async function readChatFile(file: File, progress: (s: string) => void, stop?: AbortSignal): Promise<{ raw: string; notes: number; done: number; error?: string }> {
  if (!/\.zip$/i.test(file.name)) return { raw: await file.text(), notes: 0, done: 0 };
  if (file.size > 200_000_000) return { raw: "", notes: 0, done: 0, error: "Zip is over 200 MB. Export the chat without media, or a shorter chat." };
  let files: Record<string, Uint8Array>;
  try { files = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: f => /\.txt$/i.test(f.name) || AUDIO_EXT.test(f.name) }); }
  catch { return { raw: "", notes: 0, done: 0, error: "That zip could not be opened." }; }
  const txt = Object.keys(files).find(n => /\.txt$/i.test(n));
  if (!txt) return { raw: "", notes: 0, done: 0, error: "No chat .txt file inside the zip." };
  let raw = strFromU8(files[txt]);
  const wanted = audioFiles(raw).slice(0, 40);
  const byName = (n: string) => Object.keys(files).find(k => k.split("/").pop() === n);
  const out: Record<string, string> = {};
  let err: string | undefined;
  for (const [i, n] of wanted.entries()) {
    const k = byName(n); if (!k) continue;
    progress(`Transcribing voice note ${i + 1} of ${wanted.length}…`);
    const res = await transcribe(new Blob([new Uint8Array(files[k])]), n, stop);
    if ("text" in res && res.text) out[n] = res.text; else if ("error" in res) { err = res.error; break; }
  }
  raw = insertTranscripts(raw, out);
  return { raw, notes: wanted.length, done: Object.keys(out).length, error: err };
}

type SR = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };
const SRClass = (): (new () => SR) | undefined => (window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: new () => SR }).webkitSpeechRecognition;
export const canDictate = () => typeof window !== "undefined" && !!SRClass();

/** Live dictation in the browser (Chrome and Edge). Text is processed by the browser's speech service. */
export function dictate(lang: string, onText: (t: string) => void, onEnd: (err?: string) => void): () => void {
  const C = SRClass();
  if (!C) { onEnd("Dictation is not supported in this browser. Use Chrome or Edge."); return () => {}; }
  const r = new C(); r.lang = lang; r.continuous = true; r.interimResults = false;
  r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim()); };
  r.onerror = e => onEnd(e.error === "not-allowed" ? "Microphone permission was denied." : e.error === "no-speech" ? undefined : "Dictation stopped: " + e.error);
  r.onend = () => onEnd();
  r.start();
  return () => r.stop();
}
