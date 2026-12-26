import { describe, expect, it } from "vitest";
import { analyze } from "../src/analyze";
const at = (t: string, key: string, type?: string) => analyze(t, t.length, type).reqs.filter(r => r.weightKey === key);
const one = (t: string, key: string, type?: string) => { const r = at(t, key, type); expect(r, t).toHaveLength(1); if (r[0].evidence) expect(t).toContain(r[0].evidence); return `${r[0].status}: ${r[0].text}`; };

describe("answers said in passing", () => {
  it.each([["I have hosting and a domain already.", "Confirmed: Client responsibility: hosting and domain"], ["We will buy the domain and hosting.", "Confirmed: Client responsibility: hosting and domain"], ["Please arrange the hosting. I already have a domain.", "Unclear: Only the domain name is settled"], ["You arrange hosting and domain.", "Confirmed: Hosting and domain: you arrange them"]])("hosting: %s", (t, want) => expect(one("I need a website. " + t, "hosting")).toBe(want));
  it.each(["I don't have hosting or a domain.", "Do we have to buy hosting and a domain?", "Maybe I will buy hosting and a domain.", "My cousin has hosting and a domain.", "Should I buy the hosting and domain?"])("still asks about hosting: %s", t => expect(one("I need a website. " + t, "hosting")).toBe("Missing: Hosting and domain"));
  it("colours", () => {
    expect(one("I need a website. White and gold colours please.", "design")).toBe("Confirmed: Colours: white and gold");
    expect(one("I need a website. The colours are dark blue and white.", "design")).toBe("Confirmed: Colours: dark blue and white");
    expect(one("I need a website. No red colours.", "design")).toBe("Missing: Design direction");
    expect(at("I need a website. Modern design in green and white colours.", "design").map(r => r.status).sort()).toEqual(["Confirmed", "Unclear"]);
  });
  it("social media: ads and who approves", () => {
    expect(one("Instagram posts for my shop. I will pay for the ads myself.", "adbudget")).toMatch(/^Confirmed: Ad spend: paid by the client/);
    expect(one("Instagram posts for my shop. My manager will approve the posts.", "approval")).toBe("Confirmed: Posts approved by: the client’s manager");
    expect(one("Instagram posts for my shop. We don't know who will approve the posts.", "approval")).toMatch(/^Missing/);
  });
  it("online store: delivery and products", () => {
    const s = "I need an online store to sell products. ";
    expect(one(s + "We ship across India with Delhivery.", "fulfilment")).toBe("Confirmed: Fulfilment: ship across India with Delhivery");
    expect(one(s + "I will add the products myself.", "products")).toBe("Confirmed: Product management: done by the client");
    expect(one(s + "Can I add the products myself?", "products")).toMatch(/^Missing/);
  });
  it("what they send along is not the project", () => {
    const obj = (t: string, type?: string) => analyze(t, t.length, type).reqs.find(r => r.category === "objective")?.text;
    expect(obj("I need a promo video for my shop. I will send the logo.")).toBe("Project objective: promo video");
    expect(obj("I need a logo. I will send the old logo.")).toBe("Project objective: logo");
  });
  it("a gallery is asked for, not owned", () => {
    const has = (t: string) => analyze(t).reqs.some(r => r.text === "Gallery" && r.status === "Confirmed");
    expect(has("I need a website with a contact form and a gallery.")).toBe(true); expect(has("I need a website for my gallery.")).toBe(false); expect(has("I need a website. No gallery.")).toBe(false);
  });
});

const said = (t: string) => analyze(t).reqs.filter(r => r.status !== "Missing" && r.category !== "objective").map(r => `${r.status === "Confirmed" ? "" : "? "}${r.text}`);
describe("a no in Hindi and Telugu, and things that are not settled", () => {
  it.each([["वेबसाइट के लिए red background नहीं चाहिए।", []], ["Red background नहीं, blue background चाहिए।", ["Colours: blue"]], ["వెబ్‌సైట్‌కి blue background వద్దు.", []], ["మాకు red background వద్దు, blue background కావాలి.", ["Colours: blue"]], ["Blue background కాదు, green background కావాలి.", ["Colours: green"]],
    ["We don't want red, blue or green colours.", []], ["कीमत ठीक है, white and blue colours चाहिए।", ["Colours: white and blue"]], ["I need a website. Our old site had a red background.", []], ["I need a website. The colours are redwood and ivory.", []], ["I need a website. The price for the white design is too high.", []],
    ["I need a website. I have a question about hosting and domain.", []], ["I need a website. I have to ask who will pay for hosting and domain.", []], ["I need a website. I have lost access to the domain and hosting.", []], ["I need a website. I'll get the domain and hosting this week.", ["Client responsibility: hosting and domain"]],
  ] as [string, string[]][])("%s", (t, want) => expect(said(t)).toEqual(want));
  it("who approves, who pays, who uploads", () => {
    const s = "Instagram posts for my shop. ";
    expect(one(s + "My manager will review the posts but I will approve them.", "approval")).toBe("Confirmed: Posts approved by: the client");
    expect(one(s + "My manager checks the posts.", "approval")).toMatch(/^Missing/); expect(one(s + "My manager will approve the posts and I will approve the captions.", "approval")).toMatch(/^Missing/);
    expect(one(s + "Ad spend is separate.", "adbudget")).toMatch(/^Unclear/); expect(one(s + "I will pay the ad agency.", "adbudget")).toMatch(/^Missing/);
    expect(one("I need an online store to sell products. Send the pictures and I will upload them.", "products")).toMatch(/^Missing/);
  });
});
describe("money that was sent is neither the budget nor a feature", () => {
  it.each(["मैंने ₹8,000 UPI से भेज दिए।", "₹8,000 UPI से भेज दिए।", "₹8,000 UPI ద్వారా పంపాను.", "₹8,000 యూపీఐ ద్వారా పంపాను.", "మేము ₹10,000 కట్టాము.", "₹5,000 GPay chesanu.", "₹8,000 bheje hain UPI se.", "₹8,000 credited to your account.", "Payment received via UPI.", "UPI payment received, thank you.", "Payment sent via UPI.", "I transferred the amount via UPI.", "मैंने यूपीआई से भुगतान किया है।", "I will send the balance via UPI after delivery."])("%s", t => expect(said(t)).toEqual([]));
  it.each(["बजट ₹40,000 है। मैंने ₹8,000 एडवांस भेज दिया।", "బడ్జెట్ ₹40,000. ₹8,000 పంపాను.", "बजट ₹40,000 कर दिया है।"])("the budget stays: %s", t => expect(said(t)).toEqual(["Budget: ₹40,000"]));
  it.each(["I need an online store. Make payments possible via UPI.", "I need a website. Make payments via UPI available to everyone.", "Website chahiye. UPI payment chahiye."])("a real wish stays: %s", t => expect(said(t)).toEqual(["Online payments", "Payment gateway: UPI"]));
  it("the deposit and the rest together are the whole price", () => {
    for (const t of ["Our total budget is ₹60,000. That's the deposit plus the balance.", "Budget is ₹60,000. That's the deposit and final payment combined."]) expect(said(t)).toEqual(["Budget: ₹60,000"]);
    for (const t of ["Budget is ₹60,000. That's the deposit and I will pay the rest later.", "Budget is ₹60,000. That's the deposit and the balance is ₹40,000."]) expect(said(t)).toEqual(["? Deposit only: ₹60,000"]);
  });
});
describe("one part of a sentence never cancels another part", () => {
  const W = "I need a website. ", budget = ["Budget: ₹45,000"];
  it.each(["₹45,000 में साइट चाहिए फोटो भेज दिए हैं।", "₹45,000 mein site chahiye photos bhej di hain.", "₹45,000 లో సైట్ కావాలి ఫోటోలు పంపాను.", "₹45,000 lo site kavali photos pampanu.", "₹45,000 mein site chahiye advance bhej diya.", "₹5,000 advance bhej diya website chahiye ₹45,000 mein.", "₹45,000 में वेबसाइट बना दो, मैंने लोगो भेज दिया है।", "I sent the photos, budget is ₹45,000.",
    "The budget is ₹45,000, payable by UPI.", "मेरा बजट ₹45,000 है और मैं UPI से भुगतान करूँगा।", "నా బడ్జెట్ ₹45,000. UPI ద్వారా పంపుతాను."])("the budget stays: %s", t => expect(said(t)).toEqual(budget));
  it.each(["₹9,000 भेजा है।", "₹15,000 भुगतान कर चुका हूँ।", "Maine ₹15,000 UPI se bheja hai.", "₹9,000 UPI se bheja.", "₹9,000 పంపించేశాను.", "₹8,000 చెల్లించేశాను.", "₹9,000 UPI tho pampesa.", "₹9,500 UPI dwara pampanu.", "₹9,500 sent by UPI.", "₹20,000 transfer kar diya.", "Photos ke liye ₹5,000 bhej diye.", "मैंने फोटो और ₹5,000 भेज दिए।", "₹20,000 kal bhejunga.", "I will send ₹20,000 tomorrow.",
    "Should I send your payment by UPI?", "Shall I pay you by UPI?", "Can I send the money by GPay?"])("only a payment to you: %s", t => expect(said(t)).toEqual([]));
  it.each(["I need an online store. Make payments easy via UPI.", "I need an online store. Make payments quick via UPI.", "Website with UPI payments chahiye, maine advance bhej diya.", "I need an online store with UPI payments, and I sent the advance.", "I want UPI payments on the site and I will pay you by UPI."])("customers pay on the site: %s", t => expect(said(t)).toEqual(["Online payments", "Payment gateway: UPI"]));
  it.each(["Budget ₹55,000. That's the deposit only, everything else is extra.", "Budget ₹55,000. That's the deposit for both parts.", "Budget ₹55,000. That's just the advance, we can talk about the rest together."])("a deposit stays a deposit: %s", t => expect(said(t)).toEqual(["? Deposit only: ₹55,000"]));
  it.each([["Keep the blue theme but change the price.", "blue"], ["Blue background chahiye, price batao.", "blue"], ["मुझे green background चाहिए, price बताओ।", "green"], ["Green background kavali, price cheppandi.", "green"], ["మాకు green background కావాలి, price చెప్పండి.", "green"],
    ["Red background नहीं चाहिए blue background चाहिए।", "blue"], ["Red background नहीं चाहिए, blue background रखो।", "blue"], ["Blue background వద్దు green background కావాలి.", "green"], ["Blue background వద్దు, green background పెట్టండి.", "green"], ["Red background nahi blue background chahiye.", "blue"], ["Blue background vaddu green background kavali.", "green"],
    ["मुझे सिर्फ हरा रंग चाहिए।", "green"], ["Mujhe laal rang nahi, neela rang chahiye.", "blue"], ["నా వెబ్‌సైట్‌కు ఆకుపచ్చ రంగు కావాలి.", "green"], ["Naaku erupu vaddu, neelam kavali.", "blue"], ["सफेद और नीला रंग रखो।", "white and blue"], ["Telupu rangu, bangaru rangu pettandi.", "white, gold"],
    ["Keep the existing green theme.", "green"], ["My existing website needs a new blue theme.", "blue"], ["My last site was blue, keep the blue theme.", "blue"], ["पुराना डिजाइन बदलो और blue background चाहिए।", "blue"], ["Change the red background to a blue background.", "blue"], ["I want a blue theme, how much will it cost?", "blue"], ["I want a blue theme without images.", "blue"]])("colours: %s", (t, want) => expect(said(W + t)).toEqual(["Colours: " + want]));
  it.each(["काला रंग मत रखो।", "నల్ల రంగు వద్దు.", "Change the red background.", "I want to remove the old red theme.", "The blue background is not needed.", "Can you do a blue theme?", "I don't like red colours or black colours.", "लाल रंग की साड़ी बेचते हैं।", "Pasupu kavali.", "What is the cost of blue theme design."])("no colour: %s", t => expect(said(W + t)).toEqual([]));
  it.each([["I have the domain and hosting, tell me which credentials to share.", 1], ["I will arrange hosting and domain, please ask for access.", 1], ["I have hosting and domain questions.", 0], ["I have hosting and domain but I lost the password.", 0], ["I don't have hosting and domain.", 0], ["Do I have to buy hosting and domain?", 0]] as [string, number][])("hosting: %s", (t, n) => expect(said(W + t)).toEqual(n ? ["Client responsibility: hosting and domain"] : []));
  it("ads from the fee, and products next to photos", () => {
    const s = "Instagram posts for my shop. ", shop = "I need an online store to sell products. ";
    for (const t of ["We pay for ads from your monthly fee.", "I will pay for ads out of your fee."]) expect(one(s + t, "adbudget")).toMatch(/^Unclear: Ad spend comes out of your fee/);
    for (const t of ["I will pay for ads from my own card.", "We pay for the ads, your fee is separate."]) expect(one(s + t, "adbudget")).toMatch(/^Confirmed: Ad spend: paid by the client/);
    for (const t of ["I will add the products, please compress the photos.", "You provide the pictures, I will add the products."]) expect(one(shop + t, "products")).toMatch(/^Confirmed/);
    for (const t of ["I will add the product photos.", "I won't add the products."]) expect(one(shop + t, "products")).toMatch(/^Missing/);
  });
});
describe("the last review before the freeze", () => {
  const W = "I need a website. ";
  it.each([["Our old site had a yellow background I want a white background now", "white"], ["पहले नीला रंग था अब हरा रंग चाहिए", "green"], ["पुरानी साइट पर काला रंग था अब सफेद रंग चाहिए", "white"], ["Pehle kala rang tha ab safed rang chahiye", "white"], ["పాత సైట్‌లో ఎరుపు రంగు ఉంది ఇప్పుడు నీలం రంగు కావాలి", "blue"], ["Pehle red theme tha ab mujhe navy blue background chahiye", "navy blue"],
    ["I want a blue background not the yellow theme we had", "blue"], ["I want blue background not red background", "blue"], ["I don't want a red theme I want blue theme", "blue"], ["Red background मत लगाओ blue background रखो", "blue"]])("only the colour of today: %s", (t, want) => expect(said(W + t)).toEqual(["Colours: " + want]));
  it.each([["₹30,000 में कर दो ब्रांड गाइड भेज दी है", "₹30,000"], ["₹40,000 site ke liye PDF bhej di hai", "₹40,000"], ["₹32,000 lo shop cheyyali brochure pampanu", "₹32,000"], ["The redesign is ₹52,000 I sent you the brand guide yesterday", "₹52,000"], ["Budget ₹36,000. That's the advance plus the balance due in March.", "₹36,000"], ["I sent the photos and ₹45,000 is my budget", "₹45,000"], ["Photos sent, ₹45,000 mein site bana do", "₹45,000"], ["I sent 3 photos and the site is ₹45,000", "₹45,000"]])("the price stays: %s", (t, want) => expect(said(t)).toEqual(["Budget: " + want]));
  it.each(["₹8,000 भेज दिए और फोटो भी", "Photos and ₹8,000 sent", "Jama chesanu ₹6,500", "₹6,500 aapke account mein jama kar diya", "₹6,500 upi chestanu", "I will give you my hosting login"])("nothing for the brief: %s", t => expect(said(W + t)).toEqual([]));
  it.each(["Customers will use their login to share photos", "Send login details to users by email", "Customers can deposit ₹500 into their account"])("an account on the site stays: %s", t => expect(said(W + t)).toContain("User accounts"));
  it("days, hosting by two people, descriptions", () => {
    expect(one(W + "Don't launch before 20 June 2027", "deadline")).toBe("Unclear: Earliest day: 20 June 2027"); expect(one(W + "Don't launch on 20 June 2027", "deadline")).toBe("Unclear: Date turned down: 20 June 2027");
    expect(one("I need the photos edited by 4 April 2027", "deadline")).toMatch(/^Confirmed: Delivery date/); expect(one(W + "Photos by 4 April 2027", "deadline")).toMatch(/^Unclear/);
    expect(one(W + "I will buy the domain and you will arrange hosting", "hosting")).toBe("Confirmed: Domain: the client. Hosting: you arrange it"); expect(one(W + "I will arrange the domain and hosting and you fix the payment issues", "hosting")).toMatch(/^Confirmed: Client/);
    expect(one("I need an online store to sell products. You handle the product descriptions I will upload them", "products")).toMatch(/^Missing/);
  });
});
