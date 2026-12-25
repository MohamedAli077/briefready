import { describe, expect, it } from "vitest";
import { baseOf, fits, NONE, sigOf, wordsOf, type Estimate } from "../src/deal/request";
import { sortRequest } from "../src/deal/work";

const sig = (m: string, base = "v1") => sigOf(sortRequest([], m, "website", { used: 0 }, {}), base, "20 January 2027");
const est = (m: string, base = "v1"): Estimate => ({ d: { ...NONE, cost: 800000, days: 5, hours: 12 }, sig: sig(m, base), words: wordsOf(m) });
/** Only the words, with the same sorting: the hardest case, because nothing else notices the change. */
const kept = (a: string, b: string) => fits({ d: NONE, sig: "", words: wordsOf(a) }, "", wordsOf(b));

describe("another request never keeps the old price", () => {
  it.each([
    ["Please add an admin dashboard.", "Please add an admin dashboard with analytics."],
    ["Add a login page.", "Add a login page with OTP."],
    ["Add a login page with OTP.", "Add a login page without OTP."],
    ["Create reports.", "Create reports with PDF export."],
    ["Add payment integration.", "Add payment integration with UPI."],
    ["Make a website.", "Make a website with SEO."],
    ["Make a website.", "Make a multilingual website."],
    ["Build an Android app.", "Build an Android and iOS app."],
    ["Make five pages.", "Make eight pages."], ["Make 5 pages.", "Make 8 pages."],
    ["Add an admin dashboard.", "Add a customer dashboard."],
    ["Add a dashboard.", "Add a dashboard with API integration."],
    ["Add a contact form.", "Add a contact form with SMS."],
    ["Add CSV export.", "Add PDF export."],
    ["Add login.", "Do not add login."], ["Add login.", "Don’t add login."], ["Add login.", "Add login later."],
    ["Payment is required now.", "Payment is required later."],
    ["Add Razorpay.", "Replace Razorpay with Stripe."], ["Replace Razorpay with Stripe.", "Replace Stripe with Razorpay."],
    ["Dashboard banao.", "Dashboard abhi nahi banao."], ["Login page chahiye.", "Login page OTP ke saath chahiye."],
    ["Dashboard kavali.", "Dashboard vaddu."], ["Login page pettandi.", "Login page pettakandi."],
    ["డాష్‌బోర్డ్ చేయండి", "డాష్‌బోర్డ్ చేయకండి"], ["लॉगिन जोड़ो", "लॉगिन मत जोड़ो"],
    ["Add import of products.", "Add export of products."], ["Include hosting.", "Exclude hosting."], ["Add a banner.", "Add banners."],
    ["Add a blog.", "Add a blog if the budget allows."], ["Add a blog.", "Only add a blog."], ["Add a blog.", "Add an optional blog."],
    ["The fee is ₹5000.", "The fee is $5000."], ["Add chat by 5 January.", "Add chat by 15 January."], ["I will do the hosting.", "You will do the hosting."],
    ["Add a login page.", "Add a login page with 2FA."], ["Add a login page.", "Add a login page with zxq."], // a word nobody has ever heard of
    ["Hi, analytics, reports", "Hi, reports"], ["Add login", "Add login, SMS"], ["Add a dashboard", "Hi, no blog"],
  ])("%s → %s", (a, b) => { expect(kept(a, b)).toBe(false); expect(kept(b, a)).toBe(false); });
});
describe("a corrected message keeps it", () => {
  const m = "Please add an admin dashboard.";
  it.each(["Please add an admin dashboard!", "please ADD an Admin Dashboard", "  Please   add an\nadmin   dashboard . ", "Please add an admin dashbord.", "Please add an admin dahsboard.", "Hi, please add an admin dashboard. Thanks.", "Hello Asha, can you add an admin dashboard? Thank you so much!", "Good morning! I want to add admin dashboard", "Add the admin dash-board please", "Please add add an admin dashboard."])("%s", b => { expect(kept(m, b)).toBe(true); expect(kept(b, m)).toBe(true); });
  it("numbers and joined words written another way", () => { expect(kept("Make five pages for ₹5,000", "Make 5 pages for ₹5000")).toBe(true); expect(kept("Add a sign up page", "Add a signup page")).toBe(true); expect(kept("Add an e-commerce page", "Add an ecommerce page")).toBe(true); expect(kept("Make 5 banner", "Make 5 banners")).toBe(true); });
});
describe("the whole estimate", () => {
  it("26. a request that is changed back has its price back", () => { const a = "Add an admin dashboard", e = est(a); expect(fits(e, sig(a + " with analytics"), wordsOf(a + " with analytics"))).toBe(false); expect(fits(e, sig(a), wordsOf(a))).toBe(true); expect(e.d.cost).toBe(800000); });
  it("24. another version of the agreement asks again", () => { const a = "Add an admin dashboard", e = est(a); expect(fits(e, sig(a, "v2"), wordsOf(a))).toBe(false); expect(baseOf(e.sig)).toBe("v1"); expect(baseOf("")).toBe(""); });
  it("25. a saved offer that is opened again always asks first", () => { const a = "Add an admin dashboard"; expect(fits({ ...est(a), sig: sigOf([], "v1"), words: [] }, sig(a), wordsOf(a))).toBe(false); });
  it("30. the sorting is the same and it still asks", () => { const a = "Please add an admin dashboard.", b = "Please add an admin dashboard with analytics."; expect(sig(a)).toBe(sig(b)); expect(fits(est(a), sig(b), wordsOf(b))).toBe(false); });
  it("29. a very long message costs nothing", () => { const long = "add a dashboard with analytics and reports, ".repeat(20000), odd = ["hi ".repeat(40000), "hello " + "a".repeat(80000), "i want ".repeat(20000), "-a".repeat(40000)], t = Date.now(); expect(kept(long, long + "OTP")).toBe(false); expect(kept(long, long)).toBe(true); odd.forEach(wordsOf); expect(Date.now() - t).toBeLessThan(2500); });
});
