/** Words in Hindi and Telugu script that sound clear but are not. "near" words only count next to a word about the design. */
export const VAGUE_NATIVE: { hi: string; te: string; key: "deadline" | "budget" | "design"; why: string; near?: boolean }[] = [
  { hi: "जल्दी से जल्दी|जल्द से जल्द|जल्दी|तुरंत|फटाफट|अर्जेंट", te: "త్వరగా|వెంటనే|తొందరగా|అర్జెంట్", key: "deadline", why: "Means “quickly”. Not a date. Needs a delivery date." },
  { hi: "सस्ता|सस्ती|सस्ते|कम दाम|कम खर्च|किफायती", te: "తక్కువ ధర|తక్కువ ఖర్చు|చవక|చౌక", key: "budget", why: "Means “cheap”. No amount given. Needs a budget." },
  { hi: "मॉडर्न|आधुनिक|स्टाइलिश|प्रोफेशनल|सिंपल|आकर्षक|सुंदर|खूबसूरत|बढ़िया", te: "మోడ్రన్|మోడర్న్|ఆధునిక|స్టైలిష్|ప్రొఫెషనల్|సింపుల్|ఆకర్షణీయ|అందంగా|అందమైన", key: "design", why: "Subjective. Needs a reference or style direction." },
  { hi: "अच्छा|अच्छी|अच्छे|साफ|सरल", te: "మంచి|బాగా|సరళమైన|శుభ్రంగా", key: "design", why: "Subjective. Needs a reference or style direction.", near: true },
];
