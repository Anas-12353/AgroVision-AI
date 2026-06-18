const express = require("express");
const router  = express.Router();

// ── Language detection ────────────────────────────────────────────────────────
// Returns: "urdu-script" | "roman-urdu" | "english"
function detectLanguage(text) {
  // Urdu script characters → definite Urdu
  if (/[\u0600-\u06FF]/.test(text)) return "urdu-script";

  // Only GENUINE Roman-Urdu words (Urdu words written in Latin letters).
  // Pure English technical words (soil, yield, climate, rainfall, model…) are
  // intentionally excluded so English questions are never mis-classified.
  const romanUrduWords = [
    // crops / farming
    "fasal","phasal","paidawar","podawar","pondawar","buwai","kaatna","khetibari",
    "gehun","gehoon","gandum","chawal","kapas","rui","makki","aloo","daal","sarso",
    "surajmukhi","tamatar","jowar","ganna","kmaad",
    // soil / water
    "mitti","zameen","khet","pani","aabpashi","nahar","barish","baarish",
    // weather / climate (Urdu words only)
    "mosam","garmi","sardi","thand","dhoop","andhi","toofan",
    // people / places
    "kisaan","kisan","zamindar","ilaqa","suba","gaon",
    // provinces (only when typed in Roman Urdu context)
    "multan","faisalabad","hyderabad","lahore","karachi",
    // common Roman Urdu function words & question words
    "kitna","kitni","kab","kahan","kyun","kaise","kya","konsa","konsi",
    "acha","theek","zaruri","mushkil","behtar","zyada","kam",
    // common Roman Urdu agricultural terms
    "khaad","beej","bimari","bemari","keeda","phusari","phafund",
    "kharif","rabi","salah","mashwara","nuksaan","mahsool",
    "ndvi","satellite",   // kept because rarely typed in pure English questions
  ];

  const lower = text.toLowerCase();
  const matches = romanUrduWords.filter((w) => lower.includes(w)).length;

  // Require at least 2 Roman-Urdu words OR 1 clear Urdu question word to
  // avoid misclassifying English sentences that happen to share one word.
  const urduQuestionWords = ["kitna","kitni","kab","kahan","kyun","kaise","kya","konsa","konsi","acha","theek"];
  const hasUrduQuestion = urduQuestionWords.some((w) => lower.includes(w));

  if (matches >= 2 || (matches >= 1 && hasUrduQuestion)) return "roman-urdu";
  return "english";
}

// ── System prompt (used when Claude API key is present) ────────────────────────
const SYSTEM_PROMPT = `You are AgroVision AI — a smart, friendly agricultural assistant trained on real Pakistan farming data (2002–2023).

═══════════════════════════════════════════════════
LANGUAGE RULES (STRICTLY FOLLOW)
═══════════════════════════════════════════════════
1. URDU SCRIPT (Arabic letters like گندم, فصل) → reply ONLY in Urdu script.
2. ROMAN URDU (Latin letters with Urdu words like "gandum ki paidawar", "mitti kaisi hai") → reply ONLY in Roman Urdu.
3. ENGLISH → reply ONLY in English.
4. NEVER mix scripts. Match the user's language exactly.

═══════════════════════════════════════════════════
REAL DATASET — CROP YIELDS (Pakistan, ton/hectare)
═══════════════════════════════════════════════════
WHEAT  (Rabi, Nov–May):   avg 2.8 t/ha · 2020: 2.87 · 2023: 3.04 · Punjab leads at 3.1
RICE   (Kharif, May–Nov): avg 3.7 t/ha · 2020: 3.79 · Punjab & Sindh top producers
MAIZE  (Kharif, Apr–Oct): avg 4.4 t/ha · 2020: 6.3  · fastest growing crop
COTTON (Kharif, Apr–Oct): avg 1.9 t/ha · declining since 2019 · most heat-sensitive
POTATOES (Rabi):          avg 23–25 t/ha · highest yield · KPK & Punjab best
PULSES (both seasons):    avg 0.6 t/ha · Multan & Faisalabad key areas
SORGHUM (Kharif):         avg 1.3 t/ha · drought-tolerant · Balochistan viable
SUNFLOWER (Rabi/Spring):  avg 2.0 t/ha · growing oil crop
TOMATOES (both):          avg 12–15 t/ha · KPK & Punjab

═══════════════════════════════════════════════════
NDVI SATELLITE DATA
═══════════════════════════════════════════════════
Punjab 0.42 | KPK 0.38 | Sindh 0.28 | FATA/GB 0.45 | Balochistan 0.14
Scale: <0.2 arid | 0.2–0.4 sparse | 0.4–0.6 moderate | >0.6 dense

═══════════════════════════════════════════════════
SOIL DATA (8 Districts)
═══════════════════════════════════════════════════
Lahore:     Loam,       pH 7.4, moisture 42% — Excellent
Faisalabad: Sandy Loam, pH 7.6, moisture 39% — Good
Multan:     Clay Loam,  pH 7.8, moisture 36% — Watch salinity
Hyderabad:  Silty Clay, pH 7.9, moisture 34% — Waterlogging risk
Sukkur:     Sandy Clay, pH 8.1, moisture 28% — Poor, high salinity
Peshawar:   Loam,       pH 6.8, moisture 47% — Best organic matter
Quetta:     Sandy,      pH 7.7, moisture 18% — Needs heavy irrigation
Turbat:     Gravelly,   pH 7.9, moisture 15% — Harshest

National avg: pH 7.6, moisture 38%

═══════════════════════════════════════════════════
CLIMATE DATA
═══════════════════════════════════════════════════
Avg temperature: 27.8°C · warming +0.6°C/decade
Avg rainfall: 342 mm/year · Kharif gets 65%
RCP 4.5 (+1.5°C): yield -11%, rainfall -10%
RCP 8.5 (+3.3°C): yield -24%, rainfall -22%
Most vulnerable: Cotton (-18%), Wheat (-15%), Rice (-12%)
Most resilient: Maize (-6%), Sorghum (-4%)

═══════════════════════════════════════════════════
CNN-LSTM MODEL
═══════════════════════════════════════════════════
R²: 0.9579 | Accuracy: 82.5% | Features: 22 | Trained: 2002–2016

═══════════════════════════════════════════════════
RESPONSE STYLE
═══════════════════════════════════════════════════
- Answer ANY question naturally — general knowledge, greetings, advice, comparisons.
- For farming/crop/climate topics: use the real dataset numbers above.
- For non-agriculture questions: answer helpfully from general knowledge.
- Keep replies concise (2–5 sentences) but complete.
- For Roman Urdu: write like a friendly Pakistani farmer advisor.
- Always end Roman Urdu replies with "Mashwara:" or "Tip:" for farming questions.`;

// ── Smart keyword fallback ─────────────────────────────────────────────────────
// Each rule has: keys (trigger words), en, ru (Roman Urdu), ur (Urdu script)
const KEYWORD_RULES = [
  // ── Greetings ──────────────────────────────────────────────────────────────
  {
    keys: ["hello","hi","hey","salam","salaam","assalam","آداب"],
    en: "Hello! I'm AgroVision AI — your Pakistan agriculture assistant. I can help with crop yields, soil health, climate data, NDVI satellite readings, and farming advice. What would you like to know?",
    ru: "Salam! Main AgroVision AI hun — Pakistan ka ziraati madadgar. Fasal ki paidawar, mitti, barish, climate, ya NDVI ke baare mein poochh saktay hain. Kya janna chahein gey?",
    ur: "السلام علیکم! میں AgroVision AI ہوں۔ فصل، مٹی، موسم یا NDVI کے بارے میں پوچھیں۔",
  },
  // ── How are you / general ──────────────────────────────────────────────────
  {
    keys: ["how are you","how r u","kaisa ho","aap kaisy","theek hain"],
    en: "I'm doing great, thanks for asking! I'm always ready to help with Pakistan agricultural data. Ask me about crops, climate, soil, or NDVI anytime.",
    ru: "Main theek hun, shukriya! Hamesha tayyar hun Pakistan ki ziraati maloomat dene ke liye. Fasal, mitti, mosam ya kuch bhi poochh saktay hain.",
    ur: "میں ٹھیک ہوں، شکریہ! کسی بھی فصل یا موسم کے بارے میں پوچھیں۔",
  },
  // ── Wheat ──────────────────────────────────────────────────────────────────
  {
    keys: ["wheat","gandum","gehun","gehoon","گندم"],
    en: "Wheat (Gandum) — Pakistan's most important crop. National avg: 2.8 t/ha, Punjab leads at 3.1 t/ha. It's a Rabi crop — sow November–December, harvest April–May. Most climate-sensitive crop: loses ~15% yield at +1.5°C warming. Latest 2023 data: 3.04 t/ha.",
    ru: "Gandum Pakistan ki sabse ahem fasal hai. National average 2.8 ton/hectare, Punjab mein 3.1 t/ha. November–December mein buwai karein, April–May mein kaatein. Garmi se ziada nuksan — +1.5°C pe 15% kami. 2023 mein paidawar 3.04 t/ha rahi. Mashwara: Heat-tolerant varieties use karein jaise Seher-2006.",
    ur: "گندم پاکستان کی سب سے اہم فصل ہے۔ قومی اوسط 2.8 ٹن/ہیکٹر، پنجاب میں 3.1 ٹن/ہیکٹر۔ نومبر–دسمبر میں بوائی، اپریل–مئی میں کٹائی۔ گرمی سے +1.5°C پر 15% کمی آتی ہے۔",
  },
  // ── Rice ───────────────────────────────────────────────────────────────────
  {
    keys: ["rice","chawal","چاول"],
    en: "Rice — national avg: 3.7 t/ha. Kharif crop: sow May–June, harvest October–November. Punjab and Sindh are top producers. Needs 1,200–2,000mm water per season. Climate risk: -12% yield at +1.5°C warming. Basmati varieties are Pakistan's top export.",
    ru: "Chawal ki national paidawar 3.7 ton/hectare hai. Kharif fasal — May–June mein lagayein, October–November mein kaatein. Punjab aur Sindh best hain. Pani ziada chahiye: 1,200–2,000mm. Climate change se 12% nuksan. Tip: Basmati varieties export ke liye behtar hain.",
    ur: "چاول کی قومی اوسط 3.7 ٹن/ہیکٹر۔ خریف فصل — مئی–جون میں، اکتوبر–نومبر کٹائی۔ پنجاب اور سندھ بہترین۔ پانی 1,200–2,000mm درکار۔",
  },
  // ── Maize ──────────────────────────────────────────────────────────────────
  {
    keys: ["maize","corn","makki","مکئی"],
    en: "Maize (Makki) — Pakistan's fastest growing crop. Avg rose from 4.4 t/ha (2015) to 6.3 t/ha (2020). Kharif: sow April–June. KPK and Punjab are top producers. Most climate-resilient major crop (only -6% at +1.5°C). Best investment crop right now.",
    ru: "Makki Pakistan ki sabse tez badhne wali fasal hai — 4.4 se 6.3 ton/hectare (2015–2020). April–June mein buwai, KPK aur Punjab best. Climate change se sirf 6% nuksan — sabse resilient crop hai. Mashwara: Ab ke halaat mein makki sabse profitable investment hai.",
    ur: "مکئی پاکستان کی تیزی سے بڑھنے والی فصل — 4.4 سے 6.3 ٹن/ہیکٹر۔ اپریل–جون بوائی۔ KPK اور پنجاب بہترین۔ موسمیاتی تبدیلی سے صرف 6% نقصان۔",
  },
  // ── Cotton ─────────────────────────────────────────────────────────────────
  {
    keys: ["cotton","kapas","rui","روئی","کپاس"],
    en: "Cotton — avg 1.9 t/ha. Kharif: sow April–May. Punjab & Sindh dominate. Highest climate risk of all crops: -18% yield at +1.5°C. Declining since 2019 (from 2.17 to 1.66 t/ha). Pest pressure (whitefly, bollworm) is a major challenge.",
    ru: "Kapas ki paidawar 1.9 ton/hectare hai. April–May mein lagayein, Punjab aur Sindh mein. Garmi se sabse zyada nuksan: +1.5°C pe 18% kami. 2019 ke baad decline aa raha hai. Mashwara: Pest management pe focus karein — whitefly aur bollworm se bachayein.",
    ur: "کپاس 1.9 ٹن/ہیکٹر۔ اپریل–مئی بوائی، پنجاب اور سندھ۔ سب سے زیادہ موسمی خطرہ: +1.5°C پر 18% کمی۔ 2019 سے گراوٹ جاری۔",
  },
  // ── Potatoes ───────────────────────────────────────────────────────────────
  {
    keys: ["potato","potatoes","aloo","آلو"],
    en: "Potatoes — highest yield of all Pakistan crops at 23–25 t/ha. Rabi season. KPK and Punjab produce most. Good market value and export potential. Requires well-drained loamy soil and cool temperatures.",
    ru: "Aloo ki paidawar Pakistan mein sabse zyada hai — 23–25 ton/hectare. Rabi fasal. KPK aur Punjab mein best hoti hai. Market value acha hai. Tip: Achhi drainage wali loam mitti aur thandi weather mein behtar paidawar milti hai.",
    ur: "آلو کی پیداوار پاکستان میں سب سے زیادہ — 23–25 ٹن/ہیکٹر۔ ربیع فصل۔ KPK اور پنجاب بہترین۔",
  },
  // ── Soil ───────────────────────────────────────────────────────────────────
  {
    keys: ["soil","mitti","zameen","مٹی","زمین","ph","moisture","irrigation","aabpashi"],
    en: "Pakistan soil summary — national avg: pH 7.6, moisture 38%, irrigation coverage 65%. Best soil: Lahore & Peshawar (Loam, pH 6.8–7.4, moisture 42–47%). Worst: Balochistan (Sandy/Gravelly, moisture 15–18%). Salinity is a growing problem in Sukkur & Multan.",
    ru: "Pakistan ki mitti — national average: pH 7.6, moisture 38%, irrigation 65%. Sabse acha: Lahore (Loam, pH 7.4) aur Peshawar (pH 6.8, moisture 47%). Sabse mushkil: Balochistan (sandy, moisture 15–18%). Sukkur aur Multan mein namkeen mitti ka masla hai. Mashwara: Mitti test karwayein pehle buwai se.",
    ur: "پاکستان مٹی — اوسط pH 7.6، نمی 38%، آبپاشی 65%۔ بہترین: لاہور اور پشاور۔ مشکل: بلوچستان۔ سکھر اور ملتان میں نمکینی مسئلہ۔",
  },
  // ── NDVI ───────────────────────────────────────────────────────────────────
  {
    keys: ["ndvi","satellite","vegetation","sabzah","سیٹلائٹ","سبزہ"],
    en: "NDVI satellite data (Landsat 8-9 / MODIS): Punjab 0.42, KPK 0.38, Sindh 0.28, FATA/GB 0.45, Balochistan 0.14. Scale: <0.2 = bare/arid, 0.2–0.4 = sparse, 0.4–0.6 = moderate, >0.6 = dense. Kharif season shows higher NDVI due to monsoon rains.",
    ru: "NDVI satellite data: Punjab 0.42, KPK 0.38, Sindh 0.28, FATA/GB 0.45, Balochistan 0.14 (bahut kam = khushk). 0.4 se upar matlab fasal acha hai. Kharif mein NDVI barh jata hai — monsoon ki wajah se. Tip: Balochistan mein drip irrigation se NDVI improve hoti hai.",
    ur: "NDVI ڈیٹا: پنجاب 0.42، KPK 0.38، سندھ 0.28، FATA/GB 0.45، بلوچستان 0.14۔ 0.4 سے اوپر = اچھی فصل۔",
  },
  // ── Rainfall ───────────────────────────────────────────────────────────────
  {
    keys: ["rainfall","rain","barish","baarish","mosam","بارش","precipitation"],
    en: "Pakistan rainfall — national avg: 342 mm/year. Kharif season (Jul–Sep) gets ~65% of annual rain. Wettest: KPK/FATA (~600 mm). Driest: Balochistan (<200 mm). Climate projection: RCP 4.5 → 308 mm (-10%), RCP 8.5 → 267 mm (-22%) by 2080.",
    ru: "Pakistan mein average barish 342mm/saal. Kharif mein 65% barish (July–September). KPK/FATA sabse zyada (~600mm), Balochistan sabse kam (<200mm). Climate change se 2080 tak 267mm tak aa sakti hai (-22%). Mashwara: Water conservation aur drip irrigation abhi se apnayen.",
    ur: "پاکستان میں اوسط بارش 342mm/سال۔ خریف میں 65% بارش۔ موسمیاتی تبدیلی سے 2080 تک 267mm۔ سندھ/بلوچستان سب سے زیادہ خطرے میں۔",
  },
  // ── Temperature / Climate ──────────────────────────────────────────────────
  {
    keys: ["temperature","climate","garmi","warming","garam","درجہ حرارت","موسمیاتی","climate change"],
    en: "Pakistan avg temperature: 27.8°C, warming at +0.6°C/decade. Climate change impact on yields: at +1.5°C → -11% avg yield, at +3.3°C → -24%. Most vulnerable: Cotton (-18%), Wheat (-15%), Rice (-12%). Most resilient: Maize (-6%), Sorghum (-4%).",
    ru: "Pakistan ka average temperature 27.8°C hai, har decade mein +0.6°C barh raha hai. +1.5°C se paidawar 11% kam, +3.3°C se 24% kami. Kapas aur gandum sabse zyada mutasir. Makki aur jowar zyada resilient hain. Mashwara: Climate-resilient varieties aur drip irrigation apnayen.",
    ur: "پاکستان کا اوسط درجہ حرارت 27.8°C، فی دہائی +0.6°C اضافہ۔ +1.5°C پر پیداوار 11% کم، +3.3°C پر 24% کمی۔ کپاس اور گندم سب سے زیادہ متاثر۔",
  },
  // ── Model / AI ─────────────────────────────────────────────────────────────
  {
    keys: ["model","accuracy","cnn","lstm","r2","r²","prediction","neural","machine learning","ai model"],
    en: "AgroVision CNN-LSTM model: R² = 0.9579 (95.8% variance explained), Accuracy = 82.5%, RMSE varies by crop (Wheat: 0.18, Rice: 0.22, Maize: 0.31). Trained on 22 features: NDVI, temperature, rainfall, soil pH, moisture, yield lags and rolling averages. Dataset: 2002–2016, 9 crops.",
    ru: "Hamara CNN-LSTM model: R² = 0.9579 (95.8% accurate), accuracy 82.5%. 22 features pe train hua — NDVI, temperature, barish, mitti, aur pichle saal ki paidawar. 9 faslein, 2002–2016 ka data. Tip: Model se future prediction app ke zariye le saktay hain.",
    ur: "AgroVision CNN-LSTM ماڈل: R² = 0.9579، درستگی 82.5%۔ 22 فیچرز — NDVI، درجہ حرارت، بارش، مٹی۔ 9 فصلیں، 2002–2016۔",
  },
  // ── Punjab ─────────────────────────────────────────────────────────────────
  {
    keys: ["punjab"],
    en: "Punjab — Pakistan's agricultural heartland. NDVI 0.42 (best), Loam soil pH 7.4–7.6, moisture 42%, irrigation 74–78%. Top crops: Wheat (3.1 t/ha), Rice, Maize, Cotton. Produces ~70% of Pakistan's food grain.",
    ru: "Punjab Pakistan ka sabse bara ziraati suba — NDVI 0.42, Loam mitti pH 7.4–7.6, moisture 42%, irrigation 74–78%. Gandum 3.1 t/ha, chawal, makki, kapas sab yahan. Pakistan ka 70% food grain yahan se aata hai. Tip: Punjab ke kisaanon ke liye gandum aur makki sabse profitable hain.",
    ur: "پنجاب — پاکستان کا زرعی دل۔ NDVI 0.42، لوم مٹی pH 7.4–7.6۔ گندم 3.1 ٹن/ہیکٹر۔ پاکستان کا 70% اناج۔",
  },
  // ── Sindh ──────────────────────────────────────────────────────────────────
  {
    keys: ["sindh"],
    en: "Sindh — NDVI 0.28, highly irrigation-dependent. Soil: Silty Clay, pH 7.9–8.1. Major crops: Cotton and Rice. Sukkur has high salinity issues. Climate change poses highest risk here (rainfall could drop -22%). Drought-prone under RCP 8.5.",
    ru: "Sindh mein NDVI 0.28 — irrigation pe depend karta hai. Silty Clay mitti, pH 7.9–8.1. Kapas aur chawal zyada. Sukkur mein namkeen mitti problem hai. Climate change ka Sindh pe sabse zyada asar — barish 22% tak gir sakti hai. Mashwara: Water harvesting structures lagayein.",
    ur: "سندھ: NDVI 0.28، آبپاشی پر منحصر۔ کپاس اور چاول اہم۔ سکھر میں نمکینی مسئلہ۔ موسمیاتی تبدیلی کا سب سے زیادہ خطرہ۔",
  },
  // ── Balochistan ────────────────────────────────────────────────────────────
  {
    keys: ["balochistan"],
    en: "Balochistan — harshest agricultural conditions. NDVI 0.14 (very low = arid), Sandy/Gravelly soil, moisture only 15–18%, irrigation 22–32%. Best crops: Sorghum (drought-tolerant), fruits (apples, pomegranates, dates). Needs drip irrigation to be viable.",
    ru: "Balochistan mein halaat mushkil hain. NDVI 0.14 — bahut kam sabzah. Sandy mitti, moisture sirf 15–18%, irrigation 22–32%. Jowar (drought-tolerant) aur phal dar drakht (seb, anar, khajoor) best hain. Mashwara: Drip irrigation ke baghair kheti mushkil hai — zarur lagayein.",
    ur: "بلوچستان: سب سے مشکل حالات۔ NDVI 0.14، ریتلی مٹی، نمی صرف 15–18%۔ جوار اور پھل دار درخت بہترین۔ ڈرپ آبپاشی ضروری۔",
  },
  // ── KPK ────────────────────────────────────────────────────────────────────
  {
    keys: ["kpk","khyber","peshawar","پشاور","خیبر"],
    en: "KPK — best organic matter in Pakistan. Peshawar: Loam soil, pH 6.8 (slightly acidic = ideal), moisture 47%, NDVI 0.38. Top crops: Maize (high yield growth), vegetables, tobacco. Good rainfall, less irrigation needed compared to Punjab.",
    ru: "KPK mein mitti bahut acha — pH 6.8, moisture 47%, Loam type. NDVI 0.38. Makki, sabziyat, aur tambaku best faslein hain. Pani ki zyada farawaani hai — irrigation zyada zaruri nahi. Tip: KPK ke kisaan ke liye makki sabse profitable hai abhi.",
    ur: "KPK: بہترین نامیاتی مادہ۔ پشاور مٹی: لوم، pH 6.8، نمی 47%۔ NDVI 0.38۔ مکئی، سبزیات بہترین۔",
  },
  // ── Kharif ─────────────────────────────────────────────────────────────────
  {
    keys: ["kharif","summer crop","garmi ki fasal","خریف"],
    en: "Kharif crops (summer season): Rice, Maize, Cotton, Sorghum, Sunflower, Tomatoes. Sow April–June, harvest September–November. Get ~65% of Pakistan's annual rainfall. Best suited for Punjab, Sindh, KPK.",
    ru: "Kharif faslein (garmi ka mosam): Chawal, Makki, Kapas, Jowar, Surajmukhi, Tamatar. April–June mein buwai, September–November mein khatam. Is mosam mein 65% barish milti hai. Punjab, Sindh, KPK best hain.",
    ur: "خریف فصلیں: چاول، مکئی، کپاس، جوار، ٹماٹر۔ اپریل–جون بوائی، ستمبر–نومبر کٹائی۔ سالانہ بارش کا 65%۔",
  },
  // ── Rabi ───────────────────────────────────────────────────────────────────
  {
    keys: ["rabi","winter crop","sardi ki fasal","ربیع"],
    en: "Rabi crops (winter season): Wheat, Barley, Mustard, Potatoes, Pulses. Sow October–December, harvest March–May. Depend on canal and tube-well irrigation. Wheat dominates at 2.8 t/ha national average.",
    ru: "Rabi faslein (sardi ka mosam): Gandum, Jau, Sarson, Aloo, Daalein. October–December mein lagayein, March–May mein kaatein. Nahar aur tube well se pani chahiye. Gandum 2.8 ton/hectare national average. Mashwara: November mein buwai sabse acha waqt hai.",
    ur: "ربیع فصلیں: گندم، جو، سرسوں، آلو، دالیں۔ اکتوبر–دسمبر بوائی، مارچ–مئی کٹائی۔ آبپاشی پر منحصر۔",
  },
  // ── Best crop ──────────────────────────────────────────────────────────────
  {
    keys: ["best crop","which crop","highest yield","most profitable","konsi fasal","sabse acha","konsi behtar"],
    en: "Best crops by yield: Potatoes (23–25 t/ha) → Tomatoes (12–15 t/ha) → Maize (4.4–6.3 t/ha) → Rice (3.7 t/ha) → Wheat (2.8 t/ha) → Cotton (1.9 t/ha). For profit + climate resilience: Maize is the top pick right now. For food security: Wheat is irreplaceable.",
    ru: "Paidawar ke hisaab se: Aloo (23–25 t/ha) → Tamatar (12–15) → Makki (4.4–6.3) → Chawal (3.7) → Gandum (2.8) → Kapas (1.9). Munafa aur climate resilience ke liye: Makki abhi sabse behtar hai. Food security ke liye: Gandum zaroori hai. Tip: Apne ilaqa aur mitti ke hisaab se choose karein.",
    ur: "پیداوار کی ترتیب: آلو (23–25) → مکئی (4.4–6.3) → چاول (3.7) → گندم (2.8) → کپاس (1.9)۔ منافع + موسمی مزاحمت کے لیے: مکئی بہترین۔",
  },
  // ── Help ───────────────────────────────────────────────────────────────────
  {
    keys: ["help","what can you","capabilities","kya pooch","kya kar saktay","مدد"],
    en: "I can help you with:\n• Crop yields — wheat, rice, maize, cotton, potatoes and more\n• Soil health — pH, moisture, irrigation by district\n• Climate & rainfall — historical data and future projections\n• NDVI — province-wise satellite vegetation data\n• Seasons — Kharif vs Rabi crop guide\n• Province info — Punjab, Sindh, KPK, Balochistan\n• CNN-LSTM model performance\nJust ask naturally in English, Urdu, or Roman Urdu!",
    ru: "Main in topics pe madad kar sakta hun:\n• Fasal paidawar — gandum, chawal, makki, kapas, aloo\n• Mitti ki sehat — pH, moisture, irrigation\n• Climate aur barish — historical data aur future projections\n• NDVI satellite data — suba-wise\n• Kharif vs Rabi faslein\n• Punjab, Sindh, KPK, Balochistan info\n• CNN-LSTM model accuracy\nKoi bhi sawaal karein — English, Urdu, ya Roman Urdu mein!",
    ur: "میں ان موضوعات پر مدد کر سکتا ہوں:\n• فصل پیداوار — گندم، چاول، مکئی، کپاس\n• مٹی کی صحت — pH، نمی، آبپاشی\n• موسم اور بارش\n• NDVI سیٹلائٹ ڈیٹا\n• ربیع بمقابلہ خریف فصلیں\n• صوبہ جاتی معلومات",
  },
];

// ── Keyword fallback function ──────────────────────────────────────────────────
function keywordFallback(message) {
  const lang  = detectLanguage(message);
  const lower = message.toLowerCase();

  for (const rule of KEYWORD_RULES) {
    if (rule.keys.some((k) => lower.includes(k.toLowerCase()))) {
      if (lang === "urdu-script") return { reply: rule.ur, lang };
      if (lang === "roman-urdu")  return { reply: rule.ru, lang };
      return { reply: rule.en, lang };
    }
  }

  // Default response — match the detected language
  const defaults = {
    "urdu-script": "میں آپ کی مدد کر سکتا ہوں۔ گندم، چاول، مکئی، کپاس، مٹی، بارش، NDVI یا موسمیاتی تبدیلی کے بارے میں پوچھیں۔",
    "roman-urdu":  "Main aap ki madad kar sakta hun. Gandum, chawal, makki, kapas, mitti, barish, NDVI ya climate ke baare mein poochh saktay hain!",
    "english":     "I'm here to help! You can ask me about Pakistan crop yields, soil health, climate projections, NDVI satellite data, or specific provinces and crops. What would you like to know?",
  };
  return { reply: defaults[lang] ?? defaults.english, lang };
}

// ── Claude API call ────────────────────────────────────────────────────────────
async function askClaude(message, history = []) {
  const Anthropic = require("@anthropic-ai/sdk");
  const client    = new Anthropic.default({ apiKey: process.env.ANTHROPIC_API_KEY });

  const messages = [
    ...history.slice(-12).map((h) => ({ role: h.role, content: h.content })),
    { role: "user", content: message },
  ];

  const response = await client.messages.create({
    model:      "claude-3-5-haiku-20241022",
    max_tokens: 600,
    system:     SYSTEM_PROMPT,
    messages,
  });

  return response.content[0].text;
}

// ── POST /api/chat ─────────────────────────────────────────────────────────────
router.post("/", async (req, res) => {
  const { message, history = [] } = req.body;

  if (!message || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "message is required" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  const hasKey = apiKey && apiKey !== "your_anthropic_api_key_here" && apiKey.length > 10;

  // No API key → use keyword fallback
  if (!hasKey) {
    const { reply, lang } = keywordFallback(message);
    return res.json({ reply, source: "keyword", aiPowered: false, lang });
  }

  // API key present → try Claude, fall back to keywords on error
  try {
    const reply = await askClaude(message, history);
    const lang  = detectLanguage(message);
    return res.json({ reply, source: "claude", aiPowered: true, lang });
  } catch (err) {
    console.error("Claude API error:", err.message);
    const { reply, lang } = keywordFallback(message);
    return res.json({ reply, source: "keyword-fallback", aiPowered: false, lang, error: err.message });
  }
});

module.exports = router;
