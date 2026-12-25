import { describe, expect, test } from "vitest";
import { analyze } from "../src/analyze";
import { checkChange } from "../src/change";

/** Made-up messages in Hindi and Telugu, typed in English letters or in their own script. */
const found = (t: string) => analyze(t).reqs.map(r => r.text);
const change = (t: string) => checkChange(analyze("I need a website with 5 pages, a blog and online booking. Budget ₹40,000. Delivery by 20 January 2027.").reqs, t, "website").map(c => `${c.kind}: ${c.label}`);

describe("a first message", () => {
  test.each<[string, string[], string[]]>([
    ["Login nahi chahiye, bas WhatsApp button aur gallery daal do.", ["Excluded: login", "WhatsApp button", "Gallery"], ["Project objective: App"]],
    ["Website chahiye. Site Hindi aur English dono me honi chahiye. Domain mere paas hai.", ["Languages: Hindi, English", "The client already has the domain"], []],
    ["Telugu mariyu English rendu languages lo undali. Domain naa daggara undi.", ["Languages: Telugu, English", "The client already has the domain"], []],
    ["Ek logo banwana hai. 5000 se zyada nahi de paunga.", ["Budget: 5000"], []],
    ["Logo kavali andi, 2 options chupinchandi. 6000 kante ekkuva ivvalenu.", ["Budget: 6000", "Concepts: 2 options"], []],
    ["Online store banana hai, Razorpay lagana. Dedh lakh budget.", ["Budget: 1,50,000", "Payment gateway: Razorpay"], []],
    ["Website ki 35000 fix chesam. Hosting ki 4000 separate.", ["Budget: 35000"], []],
    ["Website chahiye. Do baar changes karne dena.", ["Revisions: 2"], []],
    ["Website kavali. Rendu sarlu changes cheyyali.", ["Revisions: 2"], []],
    ["Gallery pettandi kani blog avasaram ledu.", ["Gallery", "Excluded: blog"], ["Blog"]],
    ["Website kavali. Gallery vaddu, notifications ravali.", ["Excluded: gallery", "Notifications"], ["Gallery"]],
    ["लॉगिन नहीं चाहिए, गैलरी और व्हाट्सएप बटन चाहिए।", ["Excluded: user accounts", "Gallery", "WhatsApp button"], []],
    ["ऑनलाइन स्टोर चाहिए, यूपीआई लगाना।", ["Project objective: online store", "Payment gateway: UPI"], []],
    ["ఆండ్రాయిడ్ యాప్ కావాలి. నోటిఫికేషన్లు రావాలి.", ["Project objective: app", "Notifications"], []],
  ])("%s", (t, want, not) => { const got = found(t); for (const w of want) expect(got).toContain(w); for (const w of not) expect(got).not.toContain(w); });

  test("a day next month is asked about, never guessed", () => {
    for (const t of ["Website chahiye. Agle mahine ki 10 tarikh tak chahiye.", "Website kavali. Vache nela 10 varaku kavali."]) expect(analyze(t).reqs.filter(r => r.weightKey === "deadline").map(r => r.status)).toEqual(["Unclear"]);
  });
  test("photos the client sends and a gallery that exists are not new features", () => {
    expect(found("Website chahiye. Gallery ke photos main bhej dunga.")).not.toContain("Gallery");
    expect(found("Website kavali. Gallery already undi.")).not.toContain("Gallery");
  });
  test("every quote is the client's own words", () => {
    const t = "Bhai gallery daal do. Hindi aur English dono me chahiye. Dedh lakh budget."; for (const r of analyze(t).reqs) if (r.evidence) expect(t.slice(r.start, r.end)).toBe(r.evidence);
  });
});

describe("a later message", () => {
  test.each<[string, string[]]>([
    ["Gallery mat hatana aur ek enquiry form bhi jod do", ["new: Extra request: enquiry form"]],
    ["Ek aur page badha do", ["new: Extra request: page"]],
    ["Rs 5000 lopu aithe gallery kuda pettandi", ["new: Extra request: gallery"]],
    ["ఇంకో పేజీ యాడ్ చేయండి", ["new: Extra request: ఇంకో పేజీ"]],
  ])("%s", (t, want) => expect(change(t).filter(c => !/^within/.test(c))).toEqual(want));
});
