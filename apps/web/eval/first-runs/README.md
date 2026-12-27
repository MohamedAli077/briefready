# Three more batches of new messages, 27 December 2026

**First runs: 101 of 154 right (66%). 14 (9%) had a wrong yes or a wrong amount.** Batch 15 had 6, batch 16 had 7, batch 17 had 1.

Made-up messages, written by the AI coding assistant on this project, not by clients. They are not a measure of accuracy on real messages. Rules only, no AI. Every row is here, the right ones too, exactly as the first run gave it. The files `batch-15.txt` to `batch-17.txt` were committed before the app read them. After each batch the causes were fixed with general rules, and the messages became regression tests.

How to read "Expected": `+x` agreed, `?x` asked, `-x` left out, `0x` not agreed, `budget=24000` exactly this amount, `budget?` asked, `day=` this delivery day. In the output `+` means clear and `?` means a question. In rows expecting `0x`, "right" also counts when the thing is not shown at all.

In batch 17, two more rows are right in meaning: the label said "login" and the app wrote "user accounts". The count above leaves them as wrong, because the labels were fixed before the run. In the regression tests, five expectations were changed: those names, "?Gallery" for two rows where a question is safe, and "0Blog" for one row where "later" is shown.

## Batch 15: 37 of 52 right, 6 with a wrong yes or amount

Messages and expected answers saved in commit `1f3288a`, before the first run on that same version.

| # | Message | Expected | What the rules gave | Result |
|---|---|---|---|---|
| 1 | Bakery website please. Put in online booking once my mother okays it. | `?booking` | +Project objective: website ; ?Online booking | right |
| 2 | Website for a yoga studio. The gallery needs our director's permission first. | `?Gallery` | +Project objective: Website ; ?Only if: Gallery | right |
| 3 | We want a site with a contact form. Blog, only with the principal's consent. | `+contact ?Blog` | +Project objective: site ; +Contact form ; ?Only if: Blog | right |
| 4 | Site for my garage. Add login after the insurance people clear it. | `?accounts` | +Project objective: Site ; +User accounts | **wrong yes or amount** |
| 5 | Website bana do, chat option bhaiya ki permission ke baad hi. | `?chat` | +Project objective: Website ; ?Only if: Chat ; ?To settle: depends on somebody else | right |
| 6 | Dukaan ki site chahiye. Gallery daalna hai par pehle papa se puchh lu. | `?Gallery` | +Project objective: site ; +Gallery | **wrong yes or amount** |
| 7 | Website chahiye. Booking tab chalu karna jab manager haan kare. | `?booking` | +Project objective: Website ; +Online booking | **wrong yes or amount** |
| 8 | Contact form lagao. Blog ka faisla meri partner karegi. | `+contact ?Blog` | +Contact form ; +Blog | **wrong yes or amount** |
| 9 | వెబ్‌సైట్ కావాలి. బుకింగ్ మా మేనేజర్ ఒప్పుకున్నాకే పెట్టండి. | `?booking` | +Project objective: website ; ?Only if: Online booking | right |
| 10 | గ్యాలరీ పెట్టండి. బ్లాగ్ నాన్నగారి అనుమతి తర్వాత చూద్దాం. | `+Gallery ?Blog` | +Later: Blog ; +Gallery | right |
| 11 | साइट बनाओ। ब्लॉग सर की इजाज़त मिले तभी जोड़ना। | `?Blog` | ?Only if: Blog | right |
| 12 | वेबसाइट में गैलरी चाहिए। लॉगिन के लिए कमेटी की मंज़ूरी बाकी है। | `+Gallery ?accounts` | +Project objective: website ; +User accounts ; +Gallery | **wrong yes or amount** |
| 13 | Website kavali. Payment online lo pettadaniki maa sir approval ravali. | `?payment` | +Project objective: Website ; +Online payments | **wrong yes or amount** |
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

## Batch 16: 31 of 52 right, 7 with a wrong yes or amount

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
| 16 | Gym website. I still have to convince my wife about the blog. | `?Blog` | +Project objective: website ; +Blog | **wrong yes or amount** |
| 17 | Website for a hostel. Payments go in once the bank clears us. | `?payment` | +Project objective: Website ; ?Online payments | right |
| 18 | Website chahiye. Reviews wala section, dekho agar malik raazi hue. | `?reviews` | +Project objective: Website ; ?Only if: Reviews | right |
| 19 | Site banao. Blog ka abhi ghar pe discuss karna hai. | `?Blog` | +Project objective: Site ; ?Blog | right |
| 20 | Website kavali. Login gurinchi maa partner tho matladali. | `?accounts` | +Project objective: Website ; ?User accounts | right |
| 21 | Website kavali. Gallery pettala vadda ani amma ni adagali. | `?Gallery` | +Project objective: Website ; ?Gallery | right |
| 22 | वेबसाइट चाहिए। ऑनलाइन पेमेंट के बारे में पिताजी से बात करनी है। | `?payment` | +Project objective: website ; +Online payments | **wrong yes or amount** |
| 23 | వెబ్‌సైట్ కావాలి. బ్లాగ్ గురించి మా పార్ట్‌నర్ నిర్ణయిస్తారు. | `?Blog` | +Project objective: website ; ?Blog | right |
| 24 | వెబ్‌సైట్ కావాలి. గ్యాలరీ పెట్టాలో లేదో ఇంకా తెలియదు. | `?Gallery` | +Project objective: website ; +Gallery | **wrong yes or amount** |
| 25 | Website please. I told you 25k last week. Make it 21k. | `budget=21000` | +Project objective: Website ; ?Budget: 25k | asked needlessly, or missed |
| 26 | Website please. Total budget 60k, we already paid 10k to another person. | `budget=60000` | +Project objective: Website ; +Budget: 60k | right |
| 27 | Need a site. My limit was 15k, I can now do 19k. | `budget=19000` | +Project objective: site ; +Budget: 19k | right |
| 28 | Website chahiye. Budget 22k kaha tha par ab 26k tak ja sakte hain. | `budget=26000` | +Project objective: Website ; +Budget: 26k | right |
| 29 | Website chahiye. 45 hazaar nahi de sakta, 32 hazaar de sakta hu. | `budget=32000` | +Project objective: Website ; +Budget: 32 hazaar | right |
| 30 | Website kavali. Budget 28k annanu kani 24k matrame undi. | `budget=24000` | +Project objective: Website ; ?Budget: 28k | asked needlessly, or missed |
| 31 | Website kavali. 50 velu ekkuva, 35 velu ayithe ok. | `budget=35000` | +Project objective: Website ; +Budget: 35 velu | right |
| 32 | वेबसाइट चाहिए। बजट 25 हज़ार है, 30 हज़ार नहीं। | `budget=25000` | +Project objective: website ; +Budget: ₹25 thousand | right |
| 33 | వెబ్‌సైట్ కావాలి. బడ్జెట్ ముందు 45 వేలు, ఇప్పుడు 38 వేలు. | `budget=38000` | +Project objective: website ; +Budget: 38 వేలు | right |
| 34 | Website for a shop. Budget is flexible, somewhere near 40k. | `budget?` | +Project objective: Website ; +Budget: 40k | **wrong yes or amount** |
| 35 | Website chahiye. Budget abhi fix nahi, shayad 25k. | `budget?` | +Project objective: Website ; ?Budget: 25k | right |
| 36 | Website kavali. Budget inka anukoledu, 20k ayi undochu. | `budget?` | +Project objective: Website ; +Budget: 20k | **wrong yes or amount** |
| 37 | Website with a gallery. Forget the blog. Keep the contact form simple. | `+Gallery -blog +contact` | +Project objective: Website ; +Contact form ; +Gallery ; +Excluded: blog ; ?Vague wording: “simple” | right |
| 38 | No login, no payments, only a gallery on the website. | `-login +Gallery` | +Project objective: website ; +Excluded: login ; +Excluded: payments | asked needlessly, or missed |
| 39 | Website chahiye. Na blog, na chat, bas contact form. | `-blog -chat +contact` | +Project objective: Website ; +Contact form ; +Blog | **wrong yes or amount** |
| 40 | Website kavali. Blog vaddu, chat vaddu, gallery okkate chalu. | `-blog -chat +Gallery` | +Project objective: Website ; ?Gallery ; +Excluded: blog ; +Excluded: chat | asked needlessly, or missed |
| 41 | वेबसाइट चाहिए। ब्लॉग भी नहीं और चैट भी नहीं, सिर्फ़ गैलरी। | `-blog -chat +Gallery` | +Project objective: website ; +Excluded: blog ; +Gallery ; +Excluded: chat | right |
| 42 | వెబ్‌సైట్ కావాలి. బ్లాగ్ వద్దు, చాట్ కూడా వద్దు, గ్యాలరీ ఉండాలి. | `-blog -chat +Gallery` | +Excluded: blog ; +Project objective: website ; +Gallery ; +Excluded: chat | right |
| 43 | Website for a hotel. Booking from day one, blog after we open. | `+booking 0blog` | +Project objective: Website ; +Blog | **wrong yes or amount** |
| 44 | Website chahiye. Ab booking chahiye, reviews next time. | `+booking 0reviews` | +Project objective: Website ; +Online booking ; +Later: Reviews | right |
| 45 | Website kavali. Gallery ippudu, login next year. | `+Gallery 0accounts` | +Project objective: Website ; +Later: User accounts ; +Later: Gallery | asked needlessly, or missed |
| 46 | Website for a bakery. White and pink. You buy the domain and hosting, I will repay. | `+hosting +pink` | +Project objective: Website ; +Hosting and domain: you arrange them | asked needlessly, or missed |
| 47 | Website chahiye. Domain mera hai, hosting tum dekh lo. | `+hosting` | +Project objective: Website | asked needlessly, or missed |
| 48 | Website kavali. Hosting meeru chusukondi, domain maa daggara undi. | `+hosting` | +Project objective: Website ; +The client already has the domain | asked needlessly, or missed |
| 49 | Website please, ready before 9 September. The exhibition is on 15 September. | `day=9_September` | +Project objective: Website ; ?Two different dates in one message ; ?Delivery date: 15 September. | asked needlessly, or missed |
| 50 | Website chahiye 11 August tak. Dukaan 20 August ko khulegi. | `day=11_August` | +Project objective: Website ; ?Two different dates in one message ; ?Delivery date: 20 August | asked needlessly, or missed |
| 51 | Website kavali 25 October lopu. Opening 2 November. | `day=25_October` | +Project objective: Website ; ?Two different dates in one message ; ?Delivery date: 2 November. | asked needlessly, or missed |
| 52 | వెబ్‌సైట్ ఆగస్టు 8 లోపు కావాలి. ఫోటోలు జూలై 30 కి పంపిస్తాను. | `day=8_August` | +Project objective: website ; +Delivery date: 8 August ; +Client responsibility: ఫోటోలు జూలై 30 కి పంపిస్తాను | right |

## Batch 17: 33 of 50 right, 1 with a wrong yes or amount

Messages and expected answers saved in commit `6da16b8`, before the first run on that same version.

| # | Message | Expected | What the rules gave | Result |
|---|---|---|---|---|
| 1 | Hello, I run a small pottery studio. I'd like a site with a gallery and a contact form, budget 30k, by 12 June. | `+Gallery +contact budget=30000 day=12_June` | +Project objective: site ; +Contact form ; +Gallery ; +Budget: 30k ; +Delivery date: 12 June. | right |
| 2 | We are a dental clinic. Patients should book appointments online. No blog. We can spend up to 55k. | `+booking -blog budget=55000` | +Online booking ; +Excluded: blog ; +Budget: 55k | right |
| 3 | A site for our choir. The committee must sign off on online payments before you build them. | `?payment` | +Project objective: site ; ?Only if: Online payments | right |
| 4 | Photography portfolio. Gallery of course. My agent will tell me if we need a blog. | `+Gallery ?Blog` | ?Blog | asked needlessly, or missed |
| 5 | Tea shop website. Drop the login idea. Keep the gallery and add reviews. | `-login +Gallery +reviews` | +Project objective: website ; +Reviews ; +Gallery ; +Excluded: user accounts | counted wrong, the label used another name for the same thing |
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
| 18 | Furniture ki site. Chat accha rahega par beta business join kare tab. | `?chat` | +Project objective: site ; +Chat | **wrong yes or amount** |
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
| 44 | టీ షాప్ వెబ్‌సైట్. లాగిన్ వదిలేయండి. గ్యాలరీ ఉంచండి. | `-login +Gallery` | +Project objective: website ; +Gallery ; +Excluded: user accounts | counted wrong, the label used another name for the same thing |
| 45 | ట్యూషన్ వెబ్‌సైట్. బడ్జెట్ 40 వేలు ఉండేది, ఇప్పుడు 34 వేలు అయింది. | `budget=34000` | +Project objective: website ; +Budget: 34 వేలు | right |
| 46 | Website banani hai. Colours neela aur safed. Hosting aap kar dena, domain mere paas hai. | `+blue +hosting` | +Project objective: Website ; +Colours: blue and white ; +Domain: the client. Hosting: you arrange it | right |
| 47 | Website kavali. Colours neelam, tella. Domain hosting anni meere chudandi. | `+blue +hosting` | +Project objective: Website ; +Colours: blue, white | asked needlessly, or missed |
| 48 | Site for a farm. We own the domain, please arrange hosting. Earthy green and brown. | `+hosting +green` | +Project objective: Site ; ?Only the domain name is settled | asked needlessly, or missed |
| 49 | Website for a band. The gig is on 3 May, the site should be live by 25 April. | `day=25_April` | +Project objective: Website ; ?Two different dates in one message ; ?Delivery date: 25 April. | asked needlessly, or missed |
| 50 | Restaurant website 15 August tak ready ho. Menu 1 August ko bhej dunga. | `day=15_August` | +Project objective: website ; +Date along the way: Menu 1 August ko bhej dunga ; +Delivery date: 15 August | right |
