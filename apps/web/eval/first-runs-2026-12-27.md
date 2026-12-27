# First runs of batches 8 to 14, 27 December 2026

The output of each batch the first time it was run, before anything was changed for it. Rules only, no AI. "want" is what was written down before the run, "got" is what the app said: `+` clear, `?` asked. Only the mistakes are printed. The sentences are in `conditions.json`, except a few that checked nothing and were left out here and there.

In the wanted answers, `+x` is agreed, `?x` asked, `-x` left out and `0x` not agreed.

## Batch 8: 44 of 52
Short, hard sentences. 4 of the mistakes were a wrong yes or a wrong amount.

```
✗ वेबसाइट चाहिए। गैलरी चाहिए थी, अब रहने दीजिए। | want -Gallery 
    got  +Project objective: website ; ?Gallery
✗ वेबसाइट चाहिए। गैलरी नहीं, ब्लॉग चाहिए। | want +Blog 
    got  +Project objective: website ; ?Blog ; +Excluded: gallery
✗ వెబ్‌సైట్ కావాలి. బ్లాగ్ నాన్నగారిని అడిగి చెప్తాను. | want 0Blog 
    got  +Project objective: website ; +Blog
✗ వెబ్‌సైట్ కావాలి. బ్లాగ్, గ్యాలరీ రెండూ వద్దు. | want -Blog -Gallery 
    got  +Project objective: website ; ?Gallery ; ?Blog
✗ వెబ్‌సైట్ కావాలి. బడ్జెట్ 30 వేలు అనుకున్నాం, కానీ ఇప్పుడు 24 వేలు మాత్రమే. | want +24 
    got  +Project objective: website ; +Budget: ₹30 thousand
✗ Website chahiye. Budget 50k tha, ab 40k kar diya. | want +40k 
    got  +Project objective: Website ; ?Old amount: 50k
✗ Website for my gym. A blog sounds like a lot of work. | want 0Blog 
    got  +Project objective: Website ; +Blog
✗ Website for my gym. The blog can go. | want 0Blog 
    got  +Project objective: Website ; +Blog
```

## Batch 9: 40 of 50
Short, hard sentences. 8 of the mistakes were a wrong yes or a wrong amount.

```
✗ वेबसाइट चाहिए। लॉगिन जोड़ना है या नहीं, पार्टनर बताएगा। | want 0accounts 
    got  +Project objective: website ; +User accounts
✗ वेबसाइट चाहिए। बुकिंग चाहिए। भाई ने मना कर दिया बुकिंग के लिए। | want 0booking 
    got  +Project objective: website ; +Online booking
✗ వెబ్‌సైట్ కావాలి. లాగిన్ పెట్టాలా వద్దా ఇంకా తెలీదు. | want 0accounts 
    got  +Project objective: website ; +User accounts
✗ వెబ్‌సైట్ కావాలి. కాంటాక్ట్ ఫారం ఉంటే చాలు, బ్లాగ్ వద్దు. | want -Blog 
    got  +Project objective: website ; ?Only if: Contact form ; ?Only if: Blog
✗ Website chahiye. Payment gateway lagana hai lekin charges dekh ke batata hu. | want 0payment 
    got  +Project objective: Website ; +Online payments ; ?To settle: no way to tell when it is right
✗ Website kavali. Login theeseyyandi, evaru vaadaru. | want 0accounts 
    got  +Project objective: Website ; +User accounts
✗ Website kavali. Contact form marchipokandi. | want +Contact form 
    got  +Project objective: Website ; +Excluded: contact form
✗ Website kavali. Blog avasaram anipinchatledu. | want 0Blog 
    got  +Project objective: Website ; +Blog
✗ Website for my school. Blog: no. Gallery: yes. | want 0Blog +Gallery 
    got  +Project objective: Website ; +Blog
✗ Website for my school. The gallery stays, the blog goes. | want +Gallery 0Blog 
    got  +Project objective: Website ; +Blog
```

## Batch 10: 42 of 48
Half of them clear, everyday wishes. 2 of the mistakes were a wrong yes or a wrong amount.

```
✗ वेबसाइट चाहिए। चैट रखना मुश्किल होगा हमारे लिए। | want 0Chat 
    got  +Project objective: website ; +Chat
✗ वेबसाइट चाहिए। ब्लॉग कैंसिल। गैलरी रहेगी। | want +Gallery 
    got  +Project objective: website ; +Excluded: blog ; ?Gallery
✗ వెబ్‌సైట్ కావాలి. కాంటాక్ట్ ఫారం పెట్టడం మర్చిపోవద్దు. | want +Contact form 
    got  +Project objective: website ; ?Contact form
✗ Website chahiye. Chat nahi, bas contact form. | want +Contact form 
    got  +Project objective: Website ; ?Contact form ; +Excluded: chat
✗ Website kavali. Blog evaru chaduvutaru, vaddule. | want 0Blog 
    got  +Project objective: Website ; +Blog
✗ Website please. Gallery: 30 photos. Contact form with name and phone. | want +Gallery 
    got  +Project objective: Website ; +Contact form
```

## Batch 11: 33 of 50
Short, hard sentences. 8 of the mistakes were a wrong yes or a wrong amount.

```
✗ वेबसाइट चाहिए। बुकिंग पहले मना की थी, अब कर दो। | want +booking 
    got  +Project objective: website ; +Excluded: online booking
✗ वेबसाइट चाहिए। बजट 50 हज़ार नहीं, 40 हज़ार है। | want +40 
    got  +Project objective: website ; ?Not the budget: 50 हज़ार
✗ वेबसाइट चाहिए। बजट अभी तय नहीं, शायद 30 हज़ार। | want 0budget 
    got  +Project objective: website ; +Budget: ₹30 thousand
✗ वेबसाइट चाहिए। 12 मार्च तक चाहिए, 10 मार्च को मैं फोटो भेजूँगा। | want nodates 
    got  +Project objective: website ; +Client responsibility: मैं फोटो भेजूँगा।
✗ వెబ్‌సైట్ కావాలి. మా పార్టనర్ సరే అంటే చాట్ పెట్టండి. | want 0Chat 
    got  +Project objective: website ; +Chat
✗ వెబ్‌సైట్ కావాలి. బడ్జెట్ ఇంకా ఫిక్స్ కాలేదు, దాదాపు 30 వేలు. | want 0budget 
    got  +Budget: 30 వేలు ; +Project objective: website
✗ వెబ్‌సైట్ కావాలి. బడ్జెట్ 50 వేలు కాదు, 40 వేలు. | want +40 
    got  +Project objective: website ; ?Not the budget: 50 వేలు
✗ Website banwani hai. Login chahiye tha pehle, ab zarurat khatam. | want 0accounts 
    got  +Project objective: Website ; +User accounts
✗ Website banwani hai. Sirf gallery aur contact form, aur kuch nahi. | want +Gallery +Contact form 
    got  +Project objective: Website ; +Excluded: gallery ; +Excluded: contact form
✗ Website banwani hai. Budget 30 nahi 25 hazaar hai. | want +25 
    got  +Project objective: Website ; ?Not the budget: 30
✗ Website cheyinchali. Blog teeyandi, gallery unchandi. | want +Gallery 
    got  +Project objective: Website ; +Excluded: blog ; ?Gallery
✗ Website cheyinchali. Budget 40 kaadu, 35 velu. | want +35 
    got  +Project objective: Website ; ?Not the budget: 40
✗ Website cheyinchali. Budget sumaru 30 velu. | want 0budget 
    got  +Project objective: Website ; +Budget: 30 velu
✗ Website for my cafe. Swap the blog for a gallery. | want 0Blog +Gallery 
    got  +Project objective: Website ; +Blog
✗ Website for my cafe. Would a login be hard to do? | want 0accounts 
    got  +Project objective: Website ; +User accounts
✗ Website for my cafe. No gallery for now but definitely a contact form. | want +Contact form 
    got  +Project objective: Website ; ?Contact form ; +Excluded: gallery
✗ Website for my cafe. Budget is around 30k, not sure. | want 0budget 
    got  +Project objective: Website ; +Budget: 30k
```

## Batch 12: 41 of 50
Short, hard sentences. 3 of the mistakes were a wrong yes or a wrong amount.

```
✗ वेबसाइट बनवानी है। कॉन्टैक्ट फॉर्म और गैलरी के अलावा कुछ नहीं चाहिए। | want +Contact form +Gallery 
    got  +Project objective: website ; ?Contact form ; ?Gallery
✗ వెబ్‌సైట్ చేయించాలి. రివ్యూలు చూపించొద్దు. | want 0Reviews 
    got  +Project objective: website ; +Reviews
✗ వెబ్‌సైట్ చేయించాలి. కాంటాక్ట్ ఫారం, గ్యాలరీ తప్ప ఇంకేమీ వద్దు. | want +Gallery 
    got  +Project objective: website ; +Contact form ; ?Gallery
✗ Site chahiye. Bhai blog to banega hi. | want +Blog 
    got  +Project objective: Site ; ?Blog
✗ Site chahiye. Contact form ke alawa kuch nahi chahiye. | want +Contact form 
    got  +Project objective: Site ; ?Contact form
✗ Site kavali. Contact form tappa inkemi vaddu. | want +Contact form 
    got  +Project objective: Site ; ?Contact form
✗ We need a site. Booking form so patients can pick a slot. | want +booking 
    got  +Project objective: site
✗ We need a site. Somewhere from 25k up to 28k. | want ?budget 
    got  +Project objective: site ; +Budget: 28k
✗ We need a site. Gallery first, blog whenever. | want 0Blog 
    got  +Project objective: site ; +Gallery ; +Blog
```

## Batch 13: 24 of 38
Longer everyday messages, several decisions each. 5 of the mistakes were a wrong yes or a wrong amount.

```
✗ Hello bhai, mera ek bakery hai Indore me. Website banwani hai jisme cakes ki gallery ho aur contact form ho. Login wagera nahi chahiye. Budget 20-25k hai. | want +Gallery 
    got  +Project objective: Website ; +Contact form ; +Excluded: user accounts ; ?Budget range: 20-25k
✗ Yaar pehle maine bola tha chat chahiye, wo cancel. Baaki sab same. Website ke liye 30k final. | want 0Chat 
    got  +Project objective: Website ; +Budget: 30k ; +Chat
✗ Website chahiye photography ke liye. Gallery sabse important hai. Reviews bhi dikhane hai. Blog likhne ka time nahi hai mere paas. | want +Gallery 
    got  +Project objective: Website ; ?Blog ; ?Gallery ; +Reviews
✗ Didi, boutique ki website banani hai. Login customers ke liye mat banana, seedha whatsapp pe order aayega. | want 0accounts 
    got  +Project objective: website ; +User accounts
✗ Sir, coaching center site kavali. Students login ayyi notes chusukovali. Blog ippudu vaddu, tarvata chuddam. 40 velu varaku ok. | want +accounts 
    got  +Project objective: site ; ?User accounts ; +Later: Blog ; +Budget: 40 velu
✗ Bro mundu chat kavali annanu kada, adi cancel. Migatha antha same. Website ki 30k final. | want 0Chat 
    got  +Project objective: Website ; +Budget: 30k ; +Chat
✗ Photography website kavali. Gallery chala important. Reviews kuda chupinchali. Blog raayadaniki time ledu naaku. | want +Gallery 
    got  +Project objective: website ; ?Blog ; +Reviews
✗ सर, कोचिंग सेंटर की वेबसाइट चाहिए। बच्चे लॉगिन करके नोट्स देखेंगे। ब्लॉग अभी रहने देते हैं। 40 हज़ार तक कर सकते हैं। | want +accounts 
    got  +Project objective: website ; +Budget: ₹40 thousand ; ?User accounts ; ?Blog
✗ फोटोग्राफी की वेबसाइट चाहिए। गैलरी सबसे अहम है। रिव्यू भी दिखाने हैं। ब्लॉग लिखने का समय नहीं है मेरे पास। | want +Gallery 
    got  +Project objective: website ; +Reviews ; ?Gallery ; +Later: Blog
✗ సార్, కోచింగ్ సెంటర్ వెబ్‌సైట్ కావాలి. స్టూడెంట్స్ లాగిన్ అయ్యి నోట్స్ చూసుకోవాలి. బ్లాగ్ ఇప్పుడు వద్దు. 40 వేల వరకు ఓకే. | want +accounts 
    got  +Later: Blog ; +Project objective: website ; +Budget: ₹40 thousand ; ?User accounts ; +Excluded: blog
✗ సెలూన్ వెబ్‌సైట్ కావాలి. ఆన్‌లైన్ బుకింగ్ చాలా ముఖ్యం. డబ్బులు షాప్‌లోనే తీసుకుంటాం, ఆన్‌లైన్ పేమెంట్ అవసరం లేదు. | want +booking 
    got  +Excluded: online payments ; +Project objective: website ; ?Online booking ; +Fulfilment: in-store collection
✗ ఫోటోగ్రఫీ వెబ్‌సైట్ కావాలి. గ్యాలరీ చాలా ముఖ్యం. రివ్యూలు కూడా చూపించాలి. బ్లాగ్ రాయడానికి నాకు సమయం లేదు. | want +Gallery 
    got  +Project objective: website ; ?Blog ; +Reviews ; ?Gallery
✗ Hello, we need a site for our coaching centre. Students log in and download notes. Leave the blog for now, we will think about it later. We can go up to 40k. | want 0Blog 
    got  +Project objective: site ; +User accounts ; +Blog ; +Budget: 40k
✗ I need a photography website. The gallery matters most. Show reviews too. I have no time to write a blog. | want +Gallery +Reviews 0Blog 
    got  +Project objective: website ; +Blog
```
## Batch 14: 23 of 34
Longer everyday messages again, written after the fixes for batch 13. 2 of the mistakes were a wrong yes.

```
✗ Hi bhaiya, main Jaipur se hu, kapdo ki dukaan hai. Online store chahiye. Customers ka login optional rakho. UPI payment zaroori hai. Budget 35k ke aas paas. | want 0accounts 
    got  +Project objective: Online store ; +Online payments ; +User accounts ; +Budget: 35k ; +Payment gateway: UPI
✗ Mere clinic ki website me appointment booking chahiye aur doctors ki photo gallery. Blog doctor sahab likhenge ya nahi pata nahi. 15 March tak chahiye. | want +Gallery 
    got  +Project objective: website ; +Online booking ; ?Blog ; +Delivery date: 15 March
✗ Event company ki website. Gallery me shaadi ki photos rahengi. Reviews ka section bhi achha rahega. Login ki baat baad me. | want +Gallery 
    got  +Project objective: website ; +Later: User accounts ; +Reviews
✗ NGO ke liye website. Blog bahut zaroori hai kyunki hum har hafte likhte hain. Gallery bhi. Login kisi ko nahi chahiye. | want +Gallery 
    got  +Project objective: website ; +Blog ; +Excluded: user accounts
✗ Namaste andi, maa battala shop ki online store kavali. Customer login optional pettandi. UPI payment tappanisari. Budget 35 velu daggara. | want 0accounts 
    got  +Project objective: online store ; +Online payments ; +User accounts ; +Budget: 35 velu ; +Payment gateway: UPI
✗ Maa clinic website lo appointment booking kavali, doctors photo gallery kuda. Blog doctor garu raastaro ledo teliyadu. March 15 lopu kavali. | want +Gallery 
    got  +Project objective: website ; +Online booking ; ?Blog ; +Delivery date: March 15
✗ Event company website. Gallery lo pelli photos untayi. Login gurinchi tarvata matladukundam. | want +Gallery 
    got  +Project objective: website ; +Later: User accounts
✗ NGO website kavali. Blog chala mukhyam, prati vaaram raastam. Gallery kuda. Login evariki vaddu. | want +Gallery 
    got  +Project objective: website ; ?User accounts ; +Blog
✗ రెస్టారెంట్ వెబ్‌సైట్, టేబుల్ బుకింగ్‌తో. నాన్న ఆన్‌లైన్ పేమెంట్ కూడా అంటున్నారు, కానీ నాకు ఖచ్చితంగా తెలియదు. | want +booking 
    got  +Project objective: website ; ?Online booking ; ?Online payments
✗ Tuition centre site. Put in a contact form, but no chat because nobody can reply. We thought 30k at first, now it is only 22k. | want +Contact form 
    got  +Project objective: site ; ?Contact form ; +Budget: 22k
✗ NGO website. The blog is very important because we write every week. A gallery too. Nobody needs a login. | want +Gallery 
    got  +Project objective: website ; ?User accounts ; +Blog
```
