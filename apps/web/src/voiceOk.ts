const kept = (key: string) => { try { return localStorage.getItem(key) === "1"; } catch { return false; } };

/**
 * Text is cleaned of phone numbers and emails before it reaches the AI. Sound cannot be cleaned first,
 * so the freelancer hears that once, before the first recording leaves this device.
 */
const SOUND = `<h2 id="vokt">Send this recording to the AI?</h2>
<p>To become text, the sound goes to Google Gemini or Groq. Names, numbers and anything else you can hear in it <b>cannot be hidden first</b>, as we do with typed messages.</p>
<p>BriefReady does not keep the recording. Make sure your client is fine with it. Read the text after, and delete what should not be there.</p>`;
const PICTURE = `<h2 id="vokt">Send this file to the AI?</h2>
<p>To become text, the picture goes to Google Gemini or Groq. Names, numbers and faces in it <b>cannot be hidden first</b>, as we do with typed messages.</p>
<p>BriefReady does not keep the file. Make sure your client is fine with it. Read the text after, and delete what should not be there.</p>`;
export const voiceOk = () => agree("br-voice-ok", SOUND);
/** The same for a picture or a scanned page. A PDF with real text never needs this. */
export const pictureOk = () => agree("br-picture-ok", PICTURE);
/** After this the question comes again before the next recording or picture. */
export const askedBefore = () => kept("br-voice-ok") || kept("br-picture-ok");
export const askAgain = () => { try { localStorage.removeItem("br-voice-ok"); localStorage.removeItem("br-picture-ok"); } catch { /* nothing was kept */ } };
function agree(KEY: string, words: string): Promise<boolean> {
  if (kept(KEY) || typeof document === "undefined") return Promise.resolve(true);
  return new Promise(done => {
    const d = document.createElement("dialog"); d.className = "vok"; d.setAttribute("aria-labelledby", "vokt");
    d.innerHTML = words + `<div><button type="button" class="btn primary" value="yes">Send and turn into text</button><button type="button" class="btn ghost" value="no">Do not send</button></div>`;
    const end = (ok: boolean) => { if (ok) try { localStorage.setItem(KEY, "1"); } catch { /* asked again next time */ } d.close(); d.remove(); done(ok); };
    d.addEventListener("cancel", e => { e.preventDefault(); end(false); });
    d.addEventListener("click", e => { const v = (e.target as HTMLElement).closest("button")?.value; if (v) end(v === "yes"); });
    document.body.append(d); d.showModal();
  });
}
