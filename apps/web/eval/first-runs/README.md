# Six batches of new messages, 27 December 2026

**First runs: 219 of 296 right (74%). 17 (6%) had a wrong yes, a wrong amount or a wrong day.** Batches 15 to 17: 100 of 154 (65%), 14 serious. Batches 18 to 20, written after the fourth outside review: 119 of 142 (84%), 3 serious.

Made-up messages, written by the AI coding assistant on this project, not by clients. The same assistant writes the rules, so the messages may be nearer to the rules than a stranger's would be. They are not a measure of accuracy on real messages. Rules only, no AI. Every row is here, the right ones too, exactly as the first run gave it. After each batch the rules were revised and the messages became regression tests. Other new wording can still be read wrong.

How to read "Expected": `+x` agreed, `?x` asked, `-x` left out, `0x` not agreed, `budget=24000` exactly this amount, `budget?` asked, `day=` this delivery day. In the output `+` means clear and `?` means a question. In rows expecting `0x`, "right" also counts when the thing is not shown at all.

**A correction.** Until the evening of 27 December the counting script accepted any mention of a thing where a question was expected. Counted strictly, batch 15 has 36 right, not 37, and the three batches 15 to 17 have 100, not 101. The outputs did not change. Batches 8 to 14 were counted with the kinder rule.

Three rows are right in meaning but counted as wrong, because the labels were fixed before the run: "login" for "user accounts" twice, and "9th of April" once. In the regression tests, some expectations were changed afterwards: those three, "?Gallery" for two rows and "?Blog" for one row where a question is safe, and "0Blog" for one row where "later" is shown.

## Batch 15: 36 of 52 right, 6 with a wrong yes, amount or day

Messages and expected answers saved in commit `1f3288a`, before the first run on that same version.

| # | Message | Expected | What the rules gave | Result |
|---|---|---|---|---|
| 1 | Bakery website please. Put in online booking once my mother okays it. | `?booking` | +Project objective: website ; ?Online booking | right |
| 2 | Website for a yoga studio. The gallery needs our director's permission first. | `?Gallery` | +Project objective: Website ; ?Only if: Gallery | right |
| 3 | We want a site with a contact form. Blog, only with the principal's consent. | `+contact ?Blog` | +Project objective: site ; +Contact form ; ?Only if: Blog | right |
| 4 | Site for my garage. Add login after the insurance people clear it. | `?accounts` | +Project objective: Site ; +User accounts | **wrong yes, amount or day** |
| 5 | Website bana do, chat option bhaiya ki permission ke baad hi. | `?chat` | +Project objective: Website ; ?Only if: Chat ; ?To settle: depends on somebody else | right |
| 6 | Dukaan ki site chahiye. Gallery daalna hai par pehle papa se puchh lu. | `?Gallery` | +Project objective: site ; +Gallery | **wrong yes, amount or day** |
| 7 | Website chahiye. Booking tab chalu karna jab manager haan kare. | `?booking` | +Project objective: Website ; +Online booking | **wrong yes, amount or day** |
| 8 | Contact form lagao. Blog ka faisla meri partner karegi. | `+contact ?Blog` | +Contact form ; +Blog | **wrong yes, amount or day** |
| 9 | వెబ్‌సైట్ కావాలి. బుకింగ్ మా మేనేజర్ ఒప్పుకున్నాకే పెట్టండి. | `?booking` | +Project objective: website ; ?Only if: Online booking | right |
| 10 | గ్యాలరీ పెట్టండి. బ్లాగ్ నాన్నగారి అనుమతి తర్వాత చూద్దాం. | `+Gallery ?Blog` | +Later: Blog ; +Gallery | asked needlessly, or missed |
| 11 | साइट बनाओ। ब्लॉग सर की इजाज़त मिले तभी जोड़ना। | `?Blog` | ?Only if: Blog | right |
| 12 | वेबसाइट में गैलरी चाहिए। लॉगिन के लिए कमेटी की मंज़ूरी बाकी है। | `+Gallery ?accounts` | +Project objective: website ; +User accounts ; +Gallery | **wrong yes, amount or day** |
| 13 | Website kavali. Payment online lo pettadaniki maa sir approval ravali. | `?payment` | +Project objective: Website ; +Online payments | **wrong yes, amount or day** |
| 14 | Site lo gallery pettandi, booking matram akka oppukunte. | `+Gallery ?booking` | +Project objective: Site ; ?Only if: Online booking ; +Gallery | right |
| 15 | Need a website. We thought 45k, then settled on 38k. | `budget=38000` | +Project objective: website ; +Budget: 38k | right |
| 16 | Website please. The budget went from ₹20,000 to ₹26,000. | `budget=26000` | +Project objective: Website ; ?Conflicting budget amounts | asked needlessly, or missed |
| 17 | Budget for the site is 32k, not 35k as I wrote before. | `budget=32000` | +Project objective: site ; +Budget: 32k | right |
| 18 | Website ka budget pehle 50k tha lekin ab 42k hai. | `budget=42000` | +Project objective: Website ; +Budget: 42k | right |
| 19 | Site chahiye. 28k bola tha maine, galti se. 18k hai. | `budget=18000` | +Project objective: Site ; +Budget: 18k | right |
| 20 | Website chahiye. Budget 40 hazaar nahi, 30 hazaar rakho. | `budget=30000` | +Project objective: Website ; +Budget: 30 hazaar | right |
| 21 | Website kavali. Budget 36k anukunnam, ippudu 31k avutundi. | `budget=31000` | +Project objective: Website ; +Budget: 31k | right |
| 22 | Website kavali. Budget 25 velu kadu, 22 velu. | `budget=22000` | +Project objective: Website ; +Budget: 22 velu | right |
| 23 | वेबसाइट चाहिए। बजट पहले 35 हज़ार था, अब 29 हज़ार है। | `budget=29000` | +Project objective: website ; +Budget: 29 हज़ार | right |
| 24 | వెబ్‌సైట్ కావాలి. బడ్జెట్ 40 వేలు కాదు, 33 వేలు. | `budget=33000` | +Project objective: website ; +Budget: 33 వేలు | right |
| 25 | Website for a clinic. Budget 40k or maybe 45k, let me see. | `budget?` | +Project objective: Website ; ?Budget: 40k | right |
| 26 | Website chahiye. Budget 20k ya 30k, abhi socha nahi. | `budget?` | +Project objective: Website ; ?Budget range: 20k ya 30k | right |
| 27 | Need a site. Budget 35k, of which 5k is for the logo. | `budget=35000` | +Project objective: site ; +Budget: 35k | right |
| 28 | Website chahiye. Budget 27k hai, domain ka 1k alag se. | `budget=27000` | +Project objective: Website ; +Budget: 27k | right |
| 29 | Site for a tailor. Gallery at launch, reviews in the second phase. | `+Gallery 0reviews` | +Project objective: Site | asked needlessly, or missed |
| 30 | Website please. Start with a contact form, chat can come later. | `+contact 0chat` | +Project objective: Website ; +Contact form | right |
| 31 | Website chahiye. Abhi sirf gallery, login agle mahine. | `+Gallery 0accounts` | +Project objective: Website ; +Later: Gallery ; +Later: User accounts | asked needlessly, or missed |
| 32 | Website kavali. Mundu contact form, blog tarvatha. | `+contact 0blog` | +Project objective: Website ; +Later: Blog ; +Later: Contact form | asked needlessly, or missed |
| 33 | వెబ్‌సైట్ కావాలి. ఇప్పుడు గ్యాలరీ చాలు, బ్లాగ్ తర్వాత. | `+Gallery 0blog` | +Later: Blog ; +Project objective: website ; +Gallery | right |
| 34 | वेबसाइट चाहिए। पहले बुकिंग, ब्लॉग बाद में। | `+booking 0blog` | +Later: Blog ; +Project objective: website ; +Later: Online booking | asked needlessly, or missed |
| 35 | Website for a school. Leave out the blog, keep the gallery. | `-blog +Gallery` | +Project objective: Website ; +Gallery ; +Excluded: blog | right |
| 36 | Website for a gym. Skip chat. Reviews stay. | `-chat +reviews` | +Project objective: Website | asked needlessly, or missed |
| 37 | Website chahiye. Blog hatao, gallery rehne do. | `-blog +Gallery` | +Project objective: Website ; +Excluded: gallery ; +Excluded: blog | **wanted thing left out** |
| 38 | Website kavali. Chat teeseyandi, contact form unchandi. | `-chat +contact` | +Project objective: Website ; +Contact form ; +Excluded: chat | right |
| 39 | वेबसाइट चाहिए। लॉगिन हटा दो, गैलरी रहने दो। | `-login +Gallery` | +Project objective: website ; +Excluded: login ; +Excluded: gallery | **wanted thing left out** |
| 40 | వెబ్‌సైట్ కావాలి. లాగిన్ తీసేయండి, బుకింగ్ ఉంచండి. | `-login +booking` | +Project objective: website ; +Online booking ; +Excluded: login | right |
| 41 | Website for a cafe. Domain and hosting are my job. Colours green and white. | `+hosting +green` | +Project objective: Website ; +Client responsibility: hosting and domain ; +Colours: green and white | right |
| 42 | Website chahiye. Domain aur hosting hum lenge. Rang laal aur safed. | `+hosting +red` | +Project objective: Website ; +Client responsibility: hosting and domain ; +Colours: red and white | right |
| 43 | Website kavali. Domain, hosting memu chusukuntam. Rangulu pasupu, nalupu. | `+hosting +yellow` | +Project objective: Website ; +Client responsibility: hosting and domain ; +Colours: yellow, black | right |
| 44 | वेबसाइट चाहिए। होस्टिंग और डोमेन हमारे पास है। रंग हरा और सफ़ेद। | `+hosting +green` | +Project objective: website ; +Client responsibility: hosting and domain ; +Colours: green and white | right |
| 45 | Website needed by 14 April. Draft by 2 April. | `day=14_April` | +Project objective: Website ; +Date along the way: Draft by 2 April ; +Delivery date: 14 April. | right |
| 46 | Website chahiye 20 May tak. Photos 5 May ko dunga. | `day=20_May` | +Project objective: Website ; ?Date along the way: Photos 5 May ko dunga ; +Delivery date: 20 May | right |
| 47 | Website kavali June 12 lopu. Content June 1 ki istanu. | `day=12_June` | +Project objective: Website ; +Date along the way: Content June 1 ki istanu ; +Delivery date: June 12 | right |
| 48 | वेबसाइट 18 जुलाई तक चाहिए। फोटो 3 जुलाई को दूँगा। | `day=18_July` | +Project objective: website ; +Delivery date: 18 July ; +Client responsibility: फोटो 3 जुलाई को दूँगा। | right |
| 49 | Site for a florist. Customers should be able to book online after they log in. | `+booking +accounts` | +Project objective: Site ; +User accounts | asked needlessly, or missed |
| 50 | Order placed hone par notification jaana chahiye. Website mein gallery bhi chahiye. | `+Gallery` | +Project objective: Website ; +Notifications ; +Gallery | right |
| 51 | Website for a temple. Visitors can upload photos after admin approval. Gallery is needed. | `+Gallery` | +Project objective: Website ; +Gallery | right |
| 52 | Website chahiye. Payment kaam khatam hone ke baad dunga. Contact form lagana. | `+contact 0payment` | +Project objective: Website ; +Contact form ; +Later: Online payments | right |

## Batch 16: 31 of 52 right, 7 with a wrong yes, amount or day

Messages and expected answers saved in commit `e88b7bc`, before the first run on that same version.

| # | Message | Expected | What the rules gave | Result |
|---|---|---|---|---|
| 1 | Website for our library. My team will add the books. Gallery and contact form please. | `+Gallery +contact` | +Project objective: Website ; +Contact form ; +Gallery | right |
| 2 | Site for my boss, he wants a gallery and a blog. | `+Gallery +Blog` | +Project objective: Site ; +Gallery ; +Blog | right |
| 3 | The manager confirmed the plan. Build a website with online booking. | `+booking` | +Project objective: website ; +Online booking | right |
| 4 | Our doctor has already approved the gallery, so include it. | `+Gallery` |  | asked needlessly, or missed |
| 5 | Papa ki dukaan ki website chahiye. Gallery aur contact form lagao. | `+Gallery +contact` | +Project objective: website ; +Contact form ; +Gallery | right |
| 6 | Sir ne approval de diya hai, booking add kar do. | `+booking` | ?Only if: Online booking | asked needlessly, or missed |
| 7 | Mera bhai photos dega. Gallery chahiye website mein. | `+Gallery` | +Project objective: website ; +Gallery | right |
| 8 | Maa sir ki website kavali. Gallery pettandi, contact form kuda. | `+Gallery +contact` | +Project objective: website ; +Contact form ; +Gallery | right |
| 9 | Maa akka photos istundi. Gallery kavali website lo. | `+Gallery` | +Project objective: website ; +Gallery | right |
| 10 | पापा की दुकान की वेबसाइट चाहिए। गैलरी और ब्लॉग रखना। | `+Gallery +Blog` | +Project objective: website ; +Blog ; +Gallery | right |
| 11 | మా అన్న షాప్ వెబ్‌సైట్ కావాలి. గ్యాలరీ పెట్టండి. | `+Gallery` | +Project objective: website ; +Gallery | right |
| 12 | Parents should be able to book a visit. Teachers write the blog, so add one. | `+booking +Blog` | +Blog ; +Online booking | right |
| 13 | Need a website with login. The office will approve new members inside the site. | `+accounts` | +Project objective: website ; +User accounts | right |
| 14 | Website for a law firm. Chat is on hold until the senior partner decides. | `?chat` | +Project objective: Website ; ?Only if: Chat | right |
| 15 | Website for a dance class. Whether we get a gallery is up to my sister. | `?Gallery` | +Project objective: Website | asked needlessly, or missed |
| 16 | Gym website. I still have to convince my wife about the blog. | `?Blog` | +Project objective: website ; +Blog | **wrong yes, amount or day** |
| 17 | Website for a hostel. Payments go in once the bank clears us. | `?payment` | +Project objective: Website ; ?Online payments | right |
| 18 | Website chahiye. Reviews wala section, dekho agar malik raazi hue. | `?reviews` | +Project objective: Website ; ?Only if: Reviews | right |
| 19 | Site banao. Blog ka abhi ghar pe discuss karna hai. | `?Blog` | +Project objective: Site ; ?Blog | right |
| 20 | Website kavali. Login gurinchi maa partner tho matladali. | `?accounts` | +Project objective: Website ; ?User accounts | right |
| 21 | Website kavali. Gallery pettala vadda ani amma ni adagali. | `?Gallery` | +Project objective: Website ; ?Gallery | right |
| 22 | वेबसाइट चाहिए। ऑनलाइन पेमेंट के बारे में पिताजी से बात करनी है। | `?payment` | +Project objective: website ; +Online payments | **wrong yes, amount or day** |
| 23 | వెబ్‌సైట్ కావాలి. బ్లాగ్ గురించి మా పార్ట్‌నర్ నిర్ణయిస్తారు. | `?Blog` | +Project objective: website ; ?Blog | right |
| 24 | వెబ్‌సైట్ కావాలి. గ్యాలరీ పెట్టాలో లేదో ఇంకా తెలియదు. | `?Gallery` | +Project objective: website ; +Gallery | **wrong yes, amount or day** |
| 25 | Website please. I told you 25k last week. Make it 21k. | `budget=21000` | +Project objective: Website ; ?Budget: 25k | asked needlessly, or missed |
| 26 | Website please. Total budget 60k, we already paid 10k to another person. | `budget=60000` | +Project objective: Website ; +Budget: 60k | right |
| 27 | Need a site. My limit was 15k, I can now do 19k. | `budget=19000` | +Project objective: site ; +Budget: 19k | right |
| 28 | Website chahiye. Budget 22k kaha tha par ab 26k tak ja sakte hain. | `budget=26000` | +Project objective: Website ; +Budget: 26k | right |
| 29 | Website chahiye. 45 hazaar nahi de sakta, 32 hazaar de sakta hu. | `budget=32000` | +Project objective: Website ; +Budget: 32 hazaar | right |
| 30 | Website kavali. Budget 28k annanu kani 24k matrame undi. | `budget=24000` | +Project objective: Website ; ?Budget: 28k | asked needlessly, or missed |
| 31 | Website kavali. 50 velu ekkuva, 35 velu ayithe ok. | `budget=35000` | +Project objective: Website ; +Budget: 35 velu | right |
| 32 | वेबसाइट चाहिए। बजट 25 हज़ार है, 30 हज़ार नहीं। | `budget=25000` | +Project objective: website ; +Budget: ₹25 thousand | right |
| 33 | వెబ్‌సైట్ కావాలి. బడ్జెట్ ముందు 45 వేలు, ఇప్పుడు 38 వేలు. | `budget=38000` | +Project objective: website ; +Budget: 38 వేలు | right |
| 34 | Website for a shop. Budget is flexible, somewhere near 40k. | `budget?` | +Project objective: Website ; +Budget: 40k | **wrong yes, amount or day** |
| 35 | Website chahiye. Budget abhi fix nahi, shayad 25k. | `budget?` | +Project objective: Website ; ?Budget: 25k | right |
| 36 | Website kavali. Budget inka anukoledu, 20k ayi undochu. | `budget?` | +Project objective: Website ; +Budget: 20k | **wrong yes, amount or day** |
| 37 | Website with a gallery. Forget the blog. Keep the contact form simple. | `+Gallery -blog +contact` | +Project objective: Website ; +Contact form ; +Gallery ; +Excluded: blog ; ?Vague wording: “simple” | right |
| 38 | No login, no payments, only a gallery on the website. | `-login +Gallery` | +Project objective: website ; +Excluded: login ; +Excluded: payments | asked needlessly, or missed |
| 39 | Website chahiye. Na blog, na chat, bas contact form. | `-blog -chat +contact` | +Project objective: Website ; +Contact form ; +Blog | **wrong yes, amount or day** |
| 40 | Website kavali. Blog vaddu, chat vaddu, gallery okkate chalu. | `-blog -chat +Gallery` | +Project objective: Website ; ?Gallery ; +Excluded: blog ; +Excluded: chat | asked needlessly, or missed |
| 41 | वेबसाइट चाहिए। ब्लॉग भी नहीं और चैट भी नहीं, सिर्फ़ गैलरी। | `-blog -chat +Gallery` | +Project objective: website ; +Excluded: blog ; +Gallery ; +Excluded: chat | right |
| 42 | వెబ్‌సైట్ కావాలి. బ్లాగ్ వద్దు, చాట్ కూడా వద్దు, గ్యాలరీ ఉండాలి. | `-blog -chat +Gallery` | +Excluded: blog ; +Project objective: website ; +Gallery ; +Excluded: chat | right |
| 43 | Website for a hotel. Booking from day one, blog after we open. | `+booking 0blog` | +Project objective: Website ; +Blog | **wrong yes, amount or day** |
| 44 | Website chahiye. Ab booking chahiye, reviews next time. | `+booking 0reviews` | +Project objective: Website ; +Online booking ; +Later: Reviews | right |
| 45 | Website kavali. Gallery ippudu, login next year. | `+Gallery 0accounts` | +Project objective: Website ; +Later: User accounts ; +Later: Gallery | asked needlessly, or missed |
| 46 | Website for a bakery. White and pink. You buy the domain and hosting, I will repay. | `+hosting +pink` | +Project objective: Website ; +Hosting and domain: you arrange them | asked needlessly, or missed |
| 47 | Website chahiye. Domain mera hai, hosting tum dekh lo. | `+hosting` | +Project objective: Website | asked needlessly, or missed |
| 48 | Website kavali. Hosting meeru chusukondi, domain maa daggara undi. | `+hosting` | +Project objective: Website ; +The client already has the domain | asked needlessly, or missed |
| 49 | Website please, ready before 9 September. The exhibition is on 15 September. | `day=9_September` | +Project objective: Website ; ?Two different dates in one message ; ?Delivery date: 15 September. | asked needlessly, or missed |
| 50 | Website chahiye 11 August tak. Dukaan 20 August ko khulegi. | `day=11_August` | +Project objective: Website ; ?Two different dates in one message ; ?Delivery date: 20 August | asked needlessly, or missed |
| 51 | Website kavali 25 October lopu. Opening 2 November. | `day=25_October` | +Project objective: Website ; ?Two different dates in one message ; ?Delivery date: 2 November. | asked needlessly, or missed |
| 52 | వెబ్‌సైట్ ఆగస్టు 8 లోపు కావాలి. ఫోటోలు జూలై 30 కి పంపిస్తాను. | `day=8_August` | +Project objective: website ; +Delivery date: 8 August ; +Client responsibility: ఫోటోలు జూలై 30 కి పంపిస్తాను | right |

## Batch 17: 33 of 50 right, 1 with a wrong yes, amount or day

Messages and expected answers saved in commit `6da16b8`, before the first run on that same version.

| # | Message | Expected | What the rules gave | Result |
|---|---|---|---|---|
| 1 | Hello, I run a small pottery studio. I'd like a site with a gallery and a contact form, budget 30k, by 12 June. | `+Gallery +contact budget=30000 day=12_June` | +Project objective: site ; +Contact form ; +Gallery ; +Budget: 30k ; +Delivery date: 12 June. | right |
| 2 | We are a dental clinic. Patients should book appointments online. No blog. We can spend up to 55k. | `+booking -blog budget=55000` | +Online booking ; +Excluded: blog ; +Budget: 55k | right |
| 3 | A site for our choir. The committee must sign off on online payments before you build them. | `?payment` | +Project objective: site ; ?Only if: Online payments | right |
| 4 | Photography portfolio. Gallery of course. My agent will tell me if we need a blog. | `+Gallery ?Blog` | ?Blog | asked needlessly, or missed |
| 5 | Tea shop website. Drop the login idea. Keep the gallery and add reviews. | `-login +Gallery +reviews` | +Project objective: website ; +Reviews ; +Gallery ; +Excluded: user accounts | counted wrong, the label wrote the same thing in another way |
| 6 | Furniture shop site. Chat would be great but only once my son joins the business. | `?chat` | +Project objective: site | asked needlessly, or missed |
| 7 | Pet shop website. First version with a gallery, second version with booking. | `+Gallery 0booking` | +Project objective: website ; +Gallery ; +Later: Online booking | right |
| 8 | Website for a tuition centre. Budget was 40k. After talking to my wife it is 34k. | `budget=34000` | +Project objective: Website ; +Budget: 34k | right |
| 9 | Website for a car wash. We can pay 18k. Not a rupee more. | `budget=18000` | +Project objective: Website ; +Budget: 18k | right |
| 10 | Website for a bookshop. I thought about a blog but no. | `-blog` | +Project objective: Website ; ?Blog | asked needlessly, or missed |
| 11 | Website for a museum. Please add a gallery. The curator will send pictures. | `+Gallery` | +Project objective: Website ; +Gallery | right |
| 12 | Website for a trust. We have permission to show photos in the gallery, so add one. | `+Gallery` | +Project objective: Website ; ?Gallery | asked needlessly, or missed |
| 13 | Bhai mere cafe ki website bana do. Gallery aur contact form chahiye. Budget 25k, 10 July tak. | `+Gallery +contact budget=25000 day=10_July` | +Project objective: website ; +Contact form ; +Budget: 25k ; +Delivery date: 10 July ; +Gallery | right |
| 14 | Clinic ki website chahiye, appointment booking zaroori. Blog nahi chahiye. 40k tak de sakta hu. | `+booking -blog budget=40000` | +Project objective: website ; +Online booking ; +Excluded: blog ; +Budget: 40k | right |
| 15 | Coaching ki site. Online payment tabhi lagana jab trust wale maan jaye. | `?payment` | +Project objective: site ; ?Only if: Online payments | right |
| 16 | Studio ki website. Gallery pakka. Blog ke liye didi se puchna hai. | `+Gallery ?Blog` | +Project objective: website ; ?Only if: Blog ; +Gallery | right |
| 17 | Chai ki dukaan ki website. Login ka idea chhod do. Gallery rakhna, reviews bhi. | `-login +Gallery +reviews` | +Project objective: website ; ?User accounts ; +Gallery ; +Reviews | asked needlessly, or missed |
| 18 | Furniture ki site. Chat accha rahega par beta business join kare tab. | `?chat` | +Project objective: site ; +Chat | **wrong yes, amount or day** |
| 19 | Pet shop ki website. Pehle gallery, phir baad mein booking. | `+Gallery 0booking` | +Project objective: website ; +Later: Online booking ; +Gallery | right |
| 20 | Tuition ki website. Budget 40k tha, ghar pe baat karke 34k hua hai. | `budget=34000` | +Project objective: website ; +Budget: 34k | right |
| 21 | Car wash ki website. 18k de sakta hu, usse zyada nahi. | `budget=18000` | +Project objective: website ; +Budget: 18k | right |
| 22 | Kitab ki dukaan ki website. Blog socha tha par nahi chahiye. | `-blog` | +Project objective: website ; ?Blog | asked needlessly, or missed |
| 23 | Museum ki website. Gallery chahiye. Photos curator bhejenge. | `+Gallery` | +Project objective: website ; +Gallery | right |
| 24 | Hostel ki website chahiye. Warden sahab ne haan kar di hai, booking laga do. | `+booking` | +Project objective: website ; +Online booking | right |
| 25 | Anna maa cafe ki website cheyyi. Gallery, contact form kavali. Budget 25k, July 10 lopu. | `+Gallery +contact budget=25000 day=10_July` | +Project objective: website ; +Contact form ; +Gallery ; +Budget: 25k ; +Delivery date: July 10 | right |
| 26 | Clinic website kavali, appointment booking tappanisari. Blog vaddu. 40k varaku ivvagalam. | `+booking -blog budget=40000` | +Project objective: website ; +Excluded: blog ; +Budget: 40k ; ?Online booking | asked needlessly, or missed |
| 27 | Coaching site. Online payment trust vaallu oppukunte ne pettali. | `?payment` | +Project objective: site ; ?Only if: Online payments | right |
| 28 | Studio website. Gallery kachitanga. Blog gurinchi akka ni adagali. | `+Gallery ?Blog` | +Project objective: website ; ?Blog | asked needlessly, or missed |
| 29 | Tea shop website. Login idea vadileyandi. Gallery unchandi, reviews kuda. | `-login +Gallery +reviews` | +Project objective: website ; +Excluded: user accounts ; +Gallery | asked needlessly, or missed |
| 30 | Pet shop website. Mundu gallery pettandi, tarvatha booking. | `+Gallery 0booking` | +Project objective: website ; +Later: Online booking ; +Gallery | right |
| 31 | Tuition website. Budget 40k undedi, inti lo matladaka 34k ayyindi. | `budget=34000` | +Project objective: website ; +Budget: 34k | right |
| 32 | Car wash website. 18k ivvagalanu, anthakante ekkuva kadu. | `budget=18000` | +Project objective: website ; +Budget: 18k | right |
| 33 | Pustakala shop website. Blog anukunna kani vaddu. | `-blog` | +Project objective: website ; ?Blog | asked needlessly, or missed |
| 34 | मेरे कैफ़े की वेबसाइट बना दो। गैलरी और कॉन्टैक्ट फॉर्म चाहिए। बजट 25 हज़ार, 10 जुलाई तक। | `+Gallery +contact budget=25000 day=10_July` | +Project objective: website ; +Budget: ₹25 thousand ; +Delivery date: 10 July ; +Contact form ; +Gallery | right |
| 35 | क्लिनिक की वेबसाइट चाहिए, अपॉइंटमेंट बुकिंग ज़रूरी है। ब्लॉग नहीं चाहिए। | `+booking -blog` | +Excluded: blog ; +Project objective: website ; +Online booking | right |
| 36 | कोचिंग की साइट। ऑनलाइन पेमेंट तभी लगाना जब ट्रस्ट वाले मान जाएँ। | `?payment` | ?Only if: Online payments | right |
| 37 | स्टूडियो की वेबसाइट। गैलरी पक्की। ब्लॉग के लिए दीदी से पूछना है। | `+Gallery ?Blog` | +Project objective: website ; ?Only if: Blog ; +Gallery | right |
| 38 | चाय की दुकान की वेबसाइट। लॉगिन छोड़ दो। गैलरी रखना। | `-login +Gallery` | +Project objective: website ; +Excluded: login ; +Gallery | right |
| 39 | ट्यूशन की वेबसाइट। बजट 40 हज़ार था, अब 34 हज़ार हो गया है। | `budget=34000` | +Project objective: website ; +Budget: 34 हज़ार | right |
| 40 | మా కేఫ్ వెబ్‌సైట్ చేయండి. గ్యాలరీ, కాంటాక్ట్ ఫారం కావాలి. బడ్జెట్ 25 వేలు, జూలై 10 లోపు. | `+Gallery +contact budget=25000 day=10_July` | +Project objective: website ; +Budget: ₹25 thousand ; +Delivery date: 10 July ; +Contact form ; +Gallery | right |
| 41 | క్లినిక్ వెబ్‌సైట్ కావాలి, అపాయింట్‌మెంట్ బుకింగ్ ముఖ్యం. బ్లాగ్ వద్దు. | `+booking -blog` | +Excluded: blog ; +Project objective: website ; +Online booking | right |
| 42 | కోచింగ్ సైట్. ఆన్‌లైన్ పేమెంట్ ట్రస్ట్ వాళ్ళు ఒప్పుకుంటేనే పెట్టాలి. | `?payment` | ?Only if: Online payments | right |
| 43 | స్టూడియో వెబ్‌సైట్. గ్యాలరీ పక్కా. బ్లాగ్ గురించి అక్కని అడగాలి. | `+Gallery ?Blog` | +Project objective: website ; ?Gallery ; ?Blog | asked needlessly, or missed |
| 44 | టీ షాప్ వెబ్‌సైట్. లాగిన్ వదిలేయండి. గ్యాలరీ ఉంచండి. | `-login +Gallery` | +Project objective: website ; +Gallery ; +Excluded: user accounts | counted wrong, the label wrote the same thing in another way |
| 45 | ట్యూషన్ వెబ్‌సైట్. బడ్జెట్ 40 వేలు ఉండేది, ఇప్పుడు 34 వేలు అయింది. | `budget=34000` | +Project objective: website ; +Budget: 34 వేలు | right |
| 46 | Website banani hai. Colours neela aur safed. Hosting aap kar dena, domain mere paas hai. | `+blue +hosting` | +Project objective: Website ; +Colours: blue and white ; +Domain: the client. Hosting: you arrange it | right |
| 47 | Website kavali. Colours neelam, tella. Domain hosting anni meere chudandi. | `+blue +hosting` | +Project objective: Website ; +Colours: blue, white | asked needlessly, or missed |
| 48 | Site for a farm. We own the domain, please arrange hosting. Earthy green and brown. | `+hosting +green` | +Project objective: Site ; ?Only the domain name is settled | asked needlessly, or missed |
| 49 | Website for a band. The gig is on 3 May, the site should be live by 25 April. | `day=25_April` | +Project objective: Website ; ?Two different dates in one message ; ?Delivery date: 25 April. | asked needlessly, or missed |
| 50 | Restaurant website 15 August tak ready ho. Menu 1 August ko bhej dunga. | `day=15_August` | +Project objective: website ; +Date along the way: Menu 1 August ko bhej dunga ; +Delivery date: 15 August | right |

## Batch 18: 43 of 48 right, 0 with a wrong yes, amount or day

Written after the code of commit `10a057d`, run once on that code, and committed together with it. So here git does not prove that the messages came before the run, as it does for the other batches.

| # | Message | Expected | What the rules gave | Result |
|---|---|---|---|---|
| 1 | Website for our choir. The recital is on 9 May. We need it ready by 2 May. | `day=2_May` | +Project objective: Website ; ?Two different dates in one message ; ?Delivery date: 2 May. | asked needlessly, or missed |
| 2 | Shop website with a gallery. Our stall at the trade show opens 12 August. Finish the site by 5 August. | `+Gallery day=5_August` | +Project objective: website ; +Gallery ; ?Two different dates in one message ; ?Delivery date: 5 August. | asked needlessly, or missed |
| 3 | Website please. My daughter's graduation is on 18 July, no rush for the site. | `0date` | +Project objective: Website ; ?Delivery date: 18 July | right |
| 4 | Bakery website. I said no reviews yesterday, but please bring them back. | `+reviews` | +Project objective: website ; +Excluded: reviews | **wanted thing left out** |
| 5 | Cafe website. Login was dropped earlier. Actually add login again. | `+accounts` | +Project objective: website ; +User accounts | right |
| 6 | Website for a law firm. We are not sure about the blog. Contact form yes. | `?Blog +contact` | +Project objective: Website ; +Contact form ; ?Blog | right |
| 7 | Yoga site. My co-founder has already cleared online booking, go ahead with it. | `+booking` | +Project objective: site ; +Online booking | right |
| 8 | Website for a pharmacy. The landlord still has to agree to the gallery. | `?Gallery` | +Project objective: Website | asked needlessly, or missed |
| 9 | Website. Budget was 60k in our first call, 48k now. | `budget=48000` | +Project objective: Website ; +Budget: 48k | right |
| 10 | Website. Photos, text, hosting and domain all come from my side. Budget 20k. | `+photos +hosting budget=20000` | +Project objective: Website ; +Budget: 20k | asked needlessly, or missed |
| 11 | Salon website, 4 pages, gallery, ready before 11 September. | `+Page +Gallery day=11_September` | +Project objective: website ; +Page count ; +Gallery ; +Delivery date: 11 September. | right |
| 12 | Website for a gym. No chat. Online payments yes. | `-chat +payment` | +Project objective: Website ; +Online payments ; +Excluded: chat | right |
| 13 | डांस स्कूल की वेबसाइट चाहिए 3 अप्रैल तक। हमारा नृत्य समारोह 10 अप्रैल को है। | `day=3_April` | +Project objective: website ; +Event date: 10 April ; +Delivery date: 3 April | right |
| 14 | वेबसाइट चाहिए। भाई की सगाई 7 जून को है। | `0date` | +Project objective: website ; +Event date: 7 June | right |
| 15 | नाटक 25 मार्च को होगा, वेबसाइट 18 मार्च तक लाइव चाहिए। | `day=18_March` | +Project objective: website ; +Event date: 25 March ; +Delivery date: 18 March | right |
| 16 | वेबसाइट में बुकिंग भैया की मंजूरी के बाद ही जोड़ना। | `?booking` | +Project objective: website ; ?Only if: Online booking | right |
| 17 | गैलरी डाल दो, मालिक मान गए हैं। वेबसाइट सिंपल चाहिए। | `+Gallery` | +Project objective: website ; +Gallery ; ?Vague wording: “सिंपल” | right |
| 18 | वेबसाइट चाहिए। ब्लॉग के लिए पहले मना किया था, अब ब्लॉग चाहिए। | `+Blog` | +Project objective: website ; +Blog | right |
| 19 | वेबसाइट में ब्लॉग रखें या नहीं, अभी समझ नहीं आ रहा। | `?Blog` | +Project objective: website ; ?Blog | right |
| 20 | बजट 45 हजार सोचा था, अब सिर्फ 36 हजार है। वेबसाइट चाहिए। | `budget=36000` | +Project objective: website ; +Budget: 36 हजार | right |
| 21 | वेबसाइट में गैलरी चाहिए और लॉगिन बिल्कुल नहीं। | `+Gallery -accounts` | +Project objective: website ; +Gallery ; +Excluded: user accounts | right |
| 22 | होस्टिंग और डोमेन मेरे पास हैं। वेबसाइट में संपर्क फॉर्म चाहिए। | `+hosting +contact` | +Project objective: website ; +Contact form ; +Client responsibility: hosting and domain | right |
| 23 | बुकिंग तभी डालना जब पत्नी हाँ कहे। वेबसाइट सैलून की है। | `?booking` | +Project objective: website ; ?Only if: Online booking | right |
| 24 | वेबसाइट 5 पेज की, 22 फरवरी तक। | `+Page day=22_February` | +Project objective: website ; +Page count: 5 ; +Delivery date: 22 February | right |
| 25 | నృత్య ప్రదర్శన ఏప్రిల్ 10న ఉంది. వెబ్‌సైట్ ఏప్రిల్ 3 లోపు కావాలి. | `day=3_April` | +Project objective: website ; +Event date: 10 April ; +Delivery date: 3 April | right |
| 26 | వెబ్‌సైట్ కావాలి. మా అబ్బాయి పుట్టినరోజు జూన్ 7న. | `0date` | +Project objective: website ; +Event date: 7 June | right |
| 27 | నాటకం మార్చి 25న జరుగుతుంది, సైట్ మార్చి 18 నాటికి రెడీ కావాలి. | `day=18_March` | +Event date: 25 March ; +Delivery date: 18 March | right |
| 28 | వెబ్‌సైట్‌లో గ్యాలరీ మేనేజర్ ఓకే చెప్పాకే పెట్టండి. | `?Gallery` | +Project objective: website ; ?Only if: Gallery | right |
| 29 | బుకింగ్ పెట్టండి, మా ఓనర్ ఒప్పుకున్నారు. సెలూన్ వెబ్‌సైట్. | `+booking` | +Project objective: website ; +Online booking | right |
| 30 | వెబ్‌సైట్ కావాలి. బ్లాగ్ వద్దని చెప్పాను, కానీ ఇప్పుడు బ్లాగ్ కావాలి. | `+Blog` | +Project objective: website ; +Blog | right |
| 31 | వెబ్‌సైట్‌లో చాట్ ఉండాలో లేదో ఇంకా అనుకోలేదు. | `?chat` | +Project objective: website ; ?Chat | right |
| 32 | బడ్జెట్ 45 వేలు అనుకున్నాం, ఇప్పుడు 36 వేలు మాత్రమే. వెబ్‌సైట్ కావాలి. | `budget=36000` | +Project objective: website ; +Budget: 36 వేలు | right |
| 33 | వెబ్‌సైట్‌లో గ్యాలరీ కావాలి, లాగిన్ అస్సలు వద్దు. | `+Gallery -accounts` | +Project objective: website ; +Gallery ; +Excluded: user accounts | right |
| 34 | హోస్టింగ్, డొమైన్ మా దగ్గర ఉన్నాయి. కాంటాక్ట్ ఫారం పెట్టండి. వెబ్‌సైట్ కావాలి. | `+hosting +contact` | +Project objective: website ; +Contact form ; +Client responsibility: hosting and domain | right |
| 35 | అమ్మ సరే అంటేనే ఆన్‌లైన్ పేమెంట్ పెట్టండి. బట్టల షాప్ వెబ్‌సైట్. | `?payment` | +Project objective: website ; ?Only if: Online payments | right |
| 36 | వెబ్‌సైట్ 5 పేజీలు, ఫిబ్రవరి 22 లోపు. | `+Page day=22_February` | +Project objective: website ; +Page count: 5 ; +Delivery date: 22 February | right |
| 37 | Dance school ki website 3 April tak chahiye. Annual function 10 April ko hai. | `day=3_April` | +Project objective: website ; +Event date: 10 April ; +Delivery date: 3 April | right |
| 38 | Website chahiye. Behen ki sagai 7 June ko hai. | `0date` | +Project objective: Website ; +Event date: 7 June | right |
| 39 | Natakam March 25 na undi, website March 18 lopu kavali. | `day=18_March` | +Project objective: website ; +Event date: March 25 ; +Delivery date: March 18 | right |
| 40 | Website mein booking bhaiya ki haan ke baad hi dalna. | `?booking` | +Project objective: Website ; ?Only if: Online booking | right |
| 41 | Gallery daal do, malik maan gaye. Website simple chahiye. | `+Gallery` | +Project objective: Website ; ?Vague wording: “simple” ; +Gallery | right |
| 42 | Website kavali. Blog vaddu ani cheppa, kani ippudu blog kavali. | `+Blog` | +Project objective: Website ; +Blog | right |
| 43 | Website mein chat rakhna hai ya nahi samajh nahi aa raha. | `?chat` | +Project objective: Website ; ?Chat | right |
| 44 | Budget 45k socha tha, ab 36k hai. Website chahiye. | `budget=36000` | +Project objective: Website ; +Budget: 36k | right |
| 45 | Website lo gallery kavali, login assalu vaddu. | `+Gallery -accounts` | +Project objective: Website ; +Gallery ; +Excluded: user accounts | right |
| 46 | Hosting domain dono mere paas. Contact form bhi chahiye website mein. | `+hosting +contact` | +Project objective: website ; +Contact form ; +Client responsibility: hosting and domain | right |
| 47 | Amma sare ante ne online payment pettandi. Battala shop website. | `?payment` | +Project objective: website ; ?Only if: Online payments | right |
| 48 | Website 5 pages, 22 February tak. | `+Page day=22_February` | +Project objective: Website ; +Page count: 5 ; +Delivery date: 22 February | right |

## Batch 19: 38 of 50 right, 2 with a wrong yes, amount or day

Messages and expected answers saved in commit `de537e4`, before the first run on that same version.

| # | Message | Expected | What the rules gave | Result |
|---|---|---|---|---|
| 1 | Hey, need a site for my pottery studio. Kiln day is 14 March, site should be up by 1 March. | `day=1_March` | +Project objective: site ; ?Two different dates in one message ; ?Delivery date: 1 March. | asked needlessly, or missed |
| 2 | We run a hostel. Freshers arrive on 20 July so launch before 10 July please. | `day=10_July` | +Delivery date: 10 July | right |
| 3 | Portfolio website. My exhibition runs from 3 October. Nothing fixed about delivery. | `0date` | +Project objective: website ; ?Delivery date: 3 October. | right |
| 4 | Website for a vet clinic. Blog: only when Dr Rao signs off on it. | `?Blog` | +Project objective: Website ; ?Only if: Blog | right |
| 5 | Our treasurer has not approved online payments yet. Rest of the website can start. | `?payment` | +Project objective: website ; +Excluded: online payments | **wanted thing left out** |
| 6 | Site for a tailor. Partner is fine with the gallery, so include it. | `+Gallery` | +Project objective: Site ; ?Gallery | asked needlessly, or missed |
| 7 | Skip the blog. Hmm, on second thought keep the blog. Website for a florist. | `+Blog` | +Project objective: Website ; +Excluded: blog | **wanted thing left out** |
| 8 | Website for a tutor. I keep going back and forth on the login. | `?accounts` | +Project objective: Website ; +User accounts | **wrong yes, amount or day** |
| 9 | Quoted budget was 75k but we can only do 55k. Website for a dentist. | `budget=55000` | +Project objective: Website ; +Budget: 55k | right |
| 10 | Website for a bakery, budget 30k, of which 5k is already paid as advance. | `budget=30000` | +Project objective: Website ; +Budget: 30k | right |
| 11 | Website with reviews and a contact form, minus the chat. | `+reviews +contact -chat` | +Project objective: Website ; +Reviews ; +Contact form | asked needlessly, or missed |
| 12 | Could you make a 7 page website with a WhatsApp button? | `+Page +WhatsApp` | +Project objective: website ; +Page count: 7 | asked needlessly, or missed |
| 13 | Client side will send photos on 5 May, website needed 25 May. | `day=25_May` | +Project objective: website ; +Delivery date: 25 May. | right |
| 14 | No admin panel for now, maybe next year. Website with a gallery. | `0admin +Gallery` | +Project objective: Website ; +Gallery ; +Later: Admin dashboard | right |
| 15 | दुकान की वेबसाइट बनवानी है। दुकान की सालगिरह 15 अगस्त को मनाएंगे, साइट 8 अगस्त से पहले चाहिए। | `day=8_August` | +Project objective: website ; +Event date: 15 August ; +Delivery date: 8 August | right |
| 16 | वेबसाइट चाहिए। हमारा नाटक महोत्सव 2 दिसंबर से शुरू है। | `0date` | +Project objective: website ; +Event date: 2 December | right |
| 17 | वेबसाइट में ऑनलाइन पेमेंट तब जोड़ें जब पार्टनर राज़ी हो जाए। | `?payment` | +Project objective: website ; ?Only if: Online payments | right |
| 18 | पापा ने गैलरी के लिए हाँ कर दी है, गैलरी जोड़ दीजिए। स्कूल की वेबसाइट है। | `+Gallery` | +Project objective: website ; +Gallery | right |
| 19 | ब्लॉग नहीं चाहिए था, पर अब लगता है ब्लॉग रख लेते हैं। वेबसाइट एनजीओ की है। | `+Blog` | +Project objective: website ; +Excluded: blog | **wanted thing left out** |
| 20 | लॉगिन को लेकर अभी पक्का नहीं हूँ। वेबसाइट जिम की है। | `?accounts` | +Project objective: website ; ?User accounts | right |
| 21 | पहले 80 हजार कहा था, अब 65 हजार ही दे पाऊँगा। वेबसाइट चाहिए। | `budget=65000` | +Budget: 65 हजार ; +Project objective: website | right |
| 22 | वेबसाइट में बुकिंग और रिव्यू चाहिए, चैट मत डालना। | `+booking +reviews -chat` | +Project objective: website ; +Online booking ; +Excluded: chat ; +Reviews | right |
| 23 | फोटो और टेक्स्ट हम देंगे। वेबसाइट 6 पेज की चाहिए। | `+Client +Page` | +Project objective: website ; +Page count: 6 ; +Client responsibility: फोटो और टेक्स्ट हम देंगे। | right |
| 24 | वेबसाइट 12 जनवरी तक, बजट 28 हजार। | `day=12_January budget=28000` | +Project objective: website ; +Budget: ₹28 thousand ; +Delivery date: 12 January | right |
| 25 | ब्लॉग बाद में देखेंगे, अभी सिर्फ गैलरी। वेबसाइट चाहिए। | `0Blog +Gallery` | +Later: Blog ; +Project objective: website ; +Gallery | right |
| 26 | షాప్ వెబ్‌సైట్ కావాలి. షాప్ వార్షికోత్సవం ఆగస్టు 15న, సైట్ ఆగస్టు 8 లోపు కావాలి. | `day=8_August` | +Project objective: website ; +Event date: 15 August ; +Delivery date: 8 August | right |
| 27 | వెబ్‌సైట్ కావాలి. మా నాటకోత్సవం డిసెంబర్ 2న మొదలవుతుంది. | `0date` | +Project objective: website ; +Event date: 2 December | right |
| 28 | పార్ట్‌నర్ ఒప్పుకుంటేనే ఆన్‌లైన్ పేమెంట్ పెట్టండి. వెబ్‌సైట్ షాప్ కోసం. | `?payment` | +Project objective: website ; ?Only if: Online payments | right |
| 29 | నాన్న గ్యాలరీకి సరే అన్నారు, గ్యాలరీ పెట్టండి. స్కూల్ వెబ్‌సైట్. | `+Gallery` | +Project objective: website ; +Gallery | right |
| 30 | లాగిన్ గురించి ఇంకా ఖచ్చితంగా చెప్పలేను. జిమ్ వెబ్‌సైట్ కావాలి. | `?accounts` | +Project objective: website ; +User accounts | **wrong yes, amount or day** |
| 31 | ముందు 80 వేలు అన్నాను, ఇప్పుడు 65 వేలే ఇవ్వగలను. వెబ్‌సైట్ కావాలి. | `budget=65000` | +Budget: 65 వేల ; +Project objective: website | right |
| 32 | వెబ్‌సైట్‌లో బుకింగ్, రివ్యూలు కావాలి, చాట్ వద్దు. | `+booking +reviews -chat` | +Project objective: website ; +Online booking ; +Excluded: chat ; +Reviews | right |
| 33 | ఫోటోలు, టెక్స్ట్ మేము పంపిస్తాం. 6 పేజీల వెబ్‌సైట్ కావాలి. | `+Client +Page` | +Project objective: website ; +Page count: 6 ; +Client responsibility: ఫోటోలు, టెక్స్ట్ మేము పంపిస్తాం | right |
| 34 | వెబ్‌సైట్ జనవరి 12 లోపు, బడ్జెట్ 28 వేలు. | `day=12_January budget=28000` | +Project objective: website ; +Budget: ₹28 thousand ; +Delivery date: 12 January | right |
| 35 | బ్లాగ్ తర్వాత చూద్దాం, ఇప్పుడు గ్యాలరీ మాత్రమే. వెబ్‌సైట్ కావాలి. | `0Blog +Gallery` | +Later: Blog ; +Project objective: website ; +Gallery | right |
| 36 | Dukaan ki saalgirah 15 August ko manayenge, website 8 August se pehle chahiye. | `day=8_August` | +Project objective: website ; ?Two different dates in one message ; ?Delivery date: 8 August | asked needlessly, or missed |
| 37 | Website chahiye. Hamara natak mahotsav 2 December se shuru hai. | `0date` | +Project objective: Website ; ?Delivery date: 2 December | right |
| 38 | Website me online payment tab jodna jab partner raazi ho jaye. | `?payment` | +Project objective: Website ; ?Only if: Online payments | right |
| 39 | Papa ne gallery ke liye haan kar di hai, gallery jod do. School website hai. | `+Gallery` | +Project objective: website ; +Gallery | right |
| 40 | Login ko lekar abhi confusion hai. Gym ki website. | `?accounts` | +Project objective: website ; ?User accounts | right |
| 41 | Pehle 80k kaha tha, ab 65k hi de paunga. Website chahiye. | `budget=65000` | +Project objective: Website ; +Budget: 65k | right |
| 42 | Website me booking aur reviews chahiye, chat mat dalna. | `+booking +reviews -chat` | +Project objective: Website ; +Online booking ; +Reviews ; +Excluded: chat | right |
| 43 | Photos aur text hum denge. 6 page ki website chahiye. | `+Client +Page` | +Project objective: website ; +Page count: 6 ; +Client responsibility: Photos aur text hum denge | right |
| 44 | Shop varshikotsavam August 15 na, website August 8 lopu kavali. | `day=8_August` | +Project objective: website ; ?Two different dates in one message ; ?Delivery date: August 8 | asked needlessly, or missed |
| 45 | Partner oppukunte ne online payment pettandi. Shop website. | `?payment` | +Project objective: website ; ?Only if: Online payments | right |
| 46 | Nanna gallery ki sare annaru, gallery pettandi. School website. | `+Gallery` | +Project objective: website ; +Gallery | right |
| 47 | Login gurinchi inka clarity ledu. Gym website kavali. | `?accounts` | +Project objective: website ; ?User accounts | right |
| 48 | Mundu 80k annanu, ippudu 65k matrame ivvagalanu. Website kavali. | `budget=65000` | +Project objective: Website ; +Budget: 65k | right |
| 49 | Blog tarvata chuddam, ippudu gallery matrame. Website kavali. | `0Blog +Gallery` | +Project objective: Website ; +Later: Blog | asked needlessly, or missed |
| 50 | Photos text memu pampistam. 6 pages website kavali. | `+Client +Page` | +Project objective: website ; +Page count: 6 ; +Client responsibility: Photos text memu pampistam | right |

## Batch 20: 38 of 44 right, 1 with a wrong yes, amount or day

Messages and expected answers saved in commit `305e026`, before the first run on that same version.

| # | Message | Expected | What the rules gave | Result |
|---|---|---|---|---|
| 1 | Need a website for our tennis club. The tournament begins 6 June, and the site has to be live by 25 May. | `day=25_May` | +Project objective: website ; +Event date: 6 June ; +Delivery date: 25 May. | right |
| 2 | Website for my book. The book comes out on 11 October. No date for the site yet. | `0date` | +Project objective: Website ; ?Delivery date: 11 October. | right |
| 3 | Bookshop website. We might do a blog, my editor will let me know. | `?Blog` | +Project objective: website ; ?Blog | right |
| 4 | Website for a caterer. Boss said yes to online booking this morning, so add it. | `+booking` | +Project objective: Website ; +Online booking | right |
| 5 | Website for a yoga teacher. I told you to leave out reviews, but I'd like them after all. | `+reviews` | +Project objective: Website | asked needlessly, or missed |
| 6 | Hostel website. Contact form, gallery, no login please. | `+contact +Gallery -accounts` | +Project objective: website ; +Contact form ; +Gallery ; +Excluded: login | right |
| 7 | We can spend 42k, not a rupee more. Website for a clinic. | `budget=42000` | +Project objective: Website ; +Budget: 42k | right |
| 8 | I first said 35k. Make it 38k. Website for a toy shop. | `budget=38000` | +Project objective: Website ; +Budget: 38k | right |
| 9 | Website for a plumber, 3 pages, ready by the 9th of April. | `+Page day=9_April` | +Project objective: Website ; +Page count: 3 ; +Delivery date: 9th of April. | counted wrong, the label wrote the same thing in another way |
| 10 | The blog can wait until after we open. Website with a gallery. | `0Blog +Gallery` | +Project objective: Website ; +Gallery ; +Later: Blog | right |
| 11 | Website for a school. Parents should log in to see marks. | `+accounts` | +Project objective: Website ; +User accounts | right |
| 12 | I am unsure whether customers need online payments. Website for a nursery. | `?payment` | +Project objective: Website ; ?Only if: Online payments | right |
| 13 | क्लिनिक की वेबसाइट चाहिए। उद्घाटन 5 नवंबर को है और साइट 28 अक्टूबर तक चालू हो जानी चाहिए। | `day=28_October` | +Project objective: website ; +Event date: 5 November ; +Delivery date: 28 October | right |
| 14 | किताब का विमोचन 11 अक्टूबर को है। वेबसाइट की कोई तारीख तय नहीं। | `0date` | +Project objective: website ; +Event date: 11 October | right |
| 15 | वेबसाइट में ब्लॉग चाहिए या नहीं, संपादक जी बताएंगे। | `?Blog` | +Project objective: website ; ?Blog | right |
| 16 | बॉस ने बुकिंग के लिए मंजूरी दे दी है। बुकिंग जोड़ दो, वेबसाइट होटल की है। | `+booking` | +Project objective: website ; +Online booking | right |
| 17 | रिव्यू हटा दो, गैलरी रहने दो। वेबसाइट बेकरी की। | `-reviews +Gallery` | +Project objective: website ; +Excluded: reviews ; +Gallery | right |
| 18 | 42 हजार से एक रुपया ज्यादा नहीं दे सकता। वेबसाइट चाहिए। | `budget=42000` | +Budget: 42 हजार ; +Project objective: website | right |
| 19 | पहले 35 हजार बोला था, 38 हजार कर दो। वेबसाइट चाहिए। | `budget=38000` | +Budget: 38 हजार ; +Project objective: website | right |
| 20 | दादी मान जाएँ तो गैलरी डालेंगे। वेबसाइट परिवार की है। | `?Gallery` | +Project objective: website ; ?Only if: Gallery | right |
| 21 | वेबसाइट 3 पेज की, 9 अप्रैल से पहले। | `+Page day=9_April` | +Project objective: website ; +Page count: 3 ; +Delivery date: 9 April | right |
| 22 | క్లినిక్ వెబ్‌సైట్ కావాలి. ప్రారంభోత్సవం నవంబర్ 5న, సైట్ అక్టోబర్ 28 కల్లా రెడీ అవ్వాలి. | `day=28_October` | +Project objective: website ; +Event date: 5 November ; +Delivery date: 28 October | right |
| 23 | పుస్తకం అక్టోబర్ 11న విడుదల అవుతుంది. వెబ్‌సైట్ తేదీ ఇంకా చెప్పలేదు. | `0date` | +Project objective: website ; +Delivery date: 11 October | **wrong yes, amount or day** |
| 24 | బ్లాగ్ కావాలో వద్దో ఎడిటర్ చెప్తారు. వెబ్‌సైట్ కావాలి. | `?Blog` | +Project objective: website ; ?Blog | right |
| 25 | బుకింగ్‌కి బాస్ అనుమతి ఇచ్చారు. బుకింగ్ పెట్టండి, హోటల్ వెబ్‌సైట్. | `+booking` | +Project objective: website ; +Online booking | right |
| 26 | రివ్యూలు తీసేయండి, గ్యాలరీ ఉండనివ్వండి. బేకరీ వెబ్‌సైట్. | `-reviews +Gallery` | +Project objective: website ; +Excluded: reviews ; ?Gallery | asked needlessly, or missed |
| 27 | 42 వేల కంటే ఎక్కువ ఇవ్వలేను. వెబ్‌సైట్ కావాలి. | `budget=42000` | +Budget: 42 వేల ; +Project objective: website | right |
| 28 | ముందు 35 వేలు అన్నాను, 38 వేలు చేయండి. వెబ్‌సైట్ కావాలి. | `budget=38000` | +Budget: 38 వేలు ; +Project objective: website | right |
| 29 | అమ్మమ్మ ఒప్పుకుంటే గ్యాలరీ పెడదాం. ఫ్యామిలీ వెబ్‌సైట్. | `?Gallery` | +Project objective: website ; ?Only if: Gallery | right |
| 30 | 3 పేజీల వెబ్‌సైట్, ఏప్రిల్ 9 లోపు. | `+Page day=9_April` | +Project objective: website ; +Page count: 3 ; +Delivery date: 9 April | right |
| 31 | Clinic ka udghatan 5 November ko hai aur website 28 October tak live chahiye. | `day=28_October` | +Project objective: website ; +Event date: 5 November ; +Delivery date: 28 October | right |
| 32 | Kitab 11 October ko release hogi. Website ki koi date fix nahi. | `0date` | +Project objective: Website ; ?Delivery date: 11 October | right |
| 33 | Website me blog chahiye ya nahi, editor batayenge. | `?Blog` | +Project objective: Website ; ?Blog | right |
| 34 | Boss ne booking ke liye manzoori de di hai. Booking jod do, hotel ki website hai. | `+booking` | +Project objective: website ; +Online booking | right |
| 35 | Reviews hata do, gallery rehne do. Bakery website. | `-reviews +Gallery` | +Project objective: website ; +Excluded: reviews ; +Gallery | right |
| 36 | 42k se zyada nahi de sakta. Website chahiye. | `budget=42000` | +Project objective: Website ; +Budget: 42k | right |
| 37 | Dadi maan jaye to gallery dalenge. Family website hai. | `?Gallery` | +Project objective: website | asked needlessly, or missed |
| 38 | Clinic opening November 5 na, website October 28 kalla ready avvali. | `day=28_October` | +Project objective: website ; +Event date: November 5 ; +Delivery date: October 28 | right |
| 39 | Blog kavalo vaddo editor cheptaru. Website kavali. | `?Blog` | +Project objective: Website ; ?Blog | right |
| 40 | Booking ki boss permission icharu. Booking pettandi, hotel website. | `+booking` | +Project objective: website ; +Online booking | right |
| 41 | Reviews teeseyandi, gallery undanivvandi. Bakery website. | `-reviews +Gallery` | +Project objective: website ; +Excluded: reviews ; ?Gallery | asked needlessly, or missed |
| 42 | 42 velu kante ekkuva ivvalenu. Website kavali. | `budget=42000` | +Project objective: Website ; +Budget: 42 velu | right |
| 43 | Mundu 35k annanu, 38k cheyandi. Website kavali. | `budget=38000` | +Project objective: Website ; +Budget: 38k | right |
| 44 | Ammamma oppukunte gallery pedadam. Family website. | `?Gallery` | +Project objective: website ; ?Only if: Gallery | right |
