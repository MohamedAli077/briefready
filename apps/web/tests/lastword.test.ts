import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
import { askFor } from "../src/questions";

/** Messages from a teammate's report, and others like them. The rules alone read them. */
const read = (t: string) => analyze(t, t.length, "website").reqs.filter(r => r.status !== "Missing").map(r => (r.status === "Confirmed" ? "C " : "U ") + r.text);
const cases: [string, string[], RegExp?][] = [
  // the amount in the sentence that closes the matter
  ["₹60k. Actually ₹55k. Keep it at ₹45k.", ["C Budget: ₹45k"]], ["Budget is 60k. Keep it at 45k.", ["C Budget: 45k"]], ["Budget 60k. No, 55k. Let's keep 45k.", ["C Budget: 45k"]],
  ["Budget is 70k. Actually 62k. Stick to 58k.", ["C Budget: 58k"]], ["We discussed ₹40k earlier, let's finalise ₹35k.", ["C Budget: ₹35k"]], ["budget 60k hai. nahi 55k. 45k rakhte hain", ["C Budget: 45k"]],
  ["बजट 60 हजार है। नहीं 55 हजार। 45 हजार ही रखो।", ["C Budget: 45 हजार"]], ["బడ్జెట్ 60 వేలు. కాదు 55 వేలు. 45 వేలే ఉంచండి.", ["C Budget: 45 వేలు"]], ["budget 60k. kaadu 55k. 45k unchandi", ["C Budget: 45k"]],
  ["Budget is 60k. Actually 55k. Maybe 45k.", ["U Budget: 45k"], /^C Budget/], ["budget 60k. sayad 55k", ["U Budget: 55k"], /^C Budget/],
  // money for something else does not change it
  ["Budget 60k. Actually 55k. Keep 10k for ads.", ["C Budget: 55k"]], ["Budget 60k. Actually 55k. The advance is 10k.", ["C Budget: 55k"]], ["Budget 60k. Actually 55k. Keep the domain at 1k.", ["C Budget: 55k"]],
  ["Website 50k. Logo 5k. Keep it at 4k.", ["U Budget: 4k"], /^C Budget/], ["Our budget is 40k. We need 45k followers.", ["C Budget: 40k"]], ["Budget 60k. Should we keep it at 45k?", ["U Budget: 60k"], /^C Budget/], ["Website kavali. 30k annaru kada, 25k ki final cheyandi", ["U Budget: 25k"], /^C Budget/],
  // a thought that was dropped
  ["Thought about chatbot, don't include it.", ["C Excluded: chatbot"], /^. Chat/], ["Considered a chatbot but no need to add it.", ["C Excluded: chatbot"], /^. Chat/], ["chatbot socha tha, mat lagao", ["C Excluded: chatbot"], /^. Chat/],
  ["चैटबॉट के बारे में सोचा था, मत डालो।", ["C Excluded: chatbot"], /^. Chat/], ["చాట్‌బాట్ గురించి ఆలోచించాం, పెట్టొద్దు.", ["C Excluded: chatbot"], /^. Chat/],
  ["चैटबॉट चाहिए।", ["C Chatbot"], /Chat$/i], ["చాట్‌బాట్ వద్దు.", ["C Excluded: chatbot"], /chat$/i], ["Add a chatbot.", ["C Chatbot"], /Excluded/],
  // a weekday for the work next to a day for something else
  ["I send photos Monday; website ready Friday.", ["U Deadline wording: “ready Friday”", "C Client responsibility: send photos Monday"]], ["Photos will come Tuesday; the site should be live Saturday.", ["U Deadline wording: “live Saturday”"]],
  ["I will send photos on Monday and the site must be ready by Friday.", ["C Client responsibility: send photos on Monday"]],
  // a repair is no new login
  ["Fix broken login and add a reporting dashboard.", ["C Repair: login", "C Reporting dashboard"], /User accounts/], ["login kharab hai, theek karo", ["C Repair: login"], /User accounts/],
  ["The login is broken so please rebuild the website with new login.", ["C User accounts"], /Repair/], ["I need a website with login.", ["C User accounts"], /Repair/], ["I need a website with admin dashboard.", ["C Admin dashboard"], /^. Dashboard/], ["Booking chahiye, online payment nahi; dashboard if client approves.", ["C Online booking", "U Only if: Dashboard"], /^C (?:Dashboard|Online payments)/],
  // nobody has decided, or something is not clear
  ["Client: The site should be public.\nPartner: No, employees only.\nClient: Let me check with them.", ["U Not decided yet: “employees only”"]], ["Client: No, thanks.\nClient: Let me check with my wife.", [], /Not decided/],
  ["₹70k overall. I paid 15 already; domain extra.", ["C Budget: ₹70k", "U Paid already: 15"]], ["Total 50k. I paid 10,000 already.", ["C Budget: 50k"], /Paid already/], ["I paid 15 designers before.", [], /Paid already/],
];
describe("the closing words of a message", () => {
  for (const [msg, must, never] of cases) it(msg.replace(/\n/g, " / "), () => {
    const got = read(msg); for (const m of must) expect(got).toContain(m); if (never) expect(got.filter(g => never.test(g))).toEqual([]);
  });
  it("asks about them in plain words", () => {
    const ask = (t: string, start: string) => askFor(analyze(t, t.length, "website").reqs.find(r => r.text.startsWith(start))!);
    expect(ask("Client: The site should be public.\nPartner: No, employees only.\nClient: Let me check with them.", "Not decided")).toBe("You wrote “employees only”. What have you decided?");
    expect(ask("₹70k overall. I paid 15 already; domain extra.", "Paid already")).toBe("You wrote “I paid 15”. Is that in rupees or in thousands?");
  });
  it("stays quick on a long message", () => {
    const t = "Budget 60k. Actually 55k. Keep it at 45k. The login is broken, thought about a chatbot, mat daalo ".repeat(60), at = Date.now(); read(t); expect(Date.now() - at).toBeLessThan(3000);
  });
});
