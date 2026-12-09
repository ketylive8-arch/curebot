import { SYSTEM_PROMPT, CALENDLY, SITE } from "./prompt.js";
import { classifyMessage, isYes, isNo } from "./classify.js";
import { businessReply, businessPrompt } from "./business.js";
import { callClaude, claudeAvailable, claudeState } from "./claude.js";

// ============================================================
//  תסריט השיחה של CureMindset (מנוע הטקסטים — עובד גם בלי OpenAI).
//  המטרה: להוביל כל פונה לשיחת היכרות עם קטי, בלי לחץ ובקצב של שיחה אנושית.
//   שלב 1 — פתיחה:  קבלה חמה + שאלה אחת: "בשבילך או בשביל מישהו קרוב?"
//   שלב 2 — הקשבה:  שיקוף של מה שסיפרו (לפי הנושא) + שאלה אחת שמעמיקה.
//   שלב 3 — הזמנה:  משפט קצר על איך קטי עובדת + הזמנה לשיחת היכרות ללא עלות:
//                   קישור לקלנדלי, או "כתבי לי יום ושעה ואעביר לקטי".
//   שלב 4 — סגירה:  כתבו יום/שעה → אישור + התראה לקטי (ליד חם) · "קבעתי" → תודה
//                   מחיר → הסבר + קישור · "אחשוב" → בלי לחץ, הדלת פתוחה · "לא" → פרידה יפה.
//  לא מאבחנים, לא מבטיחים תוצאות, לא נוקבים במחיר. מצוקה / בקשה לאדם — קודם לכל.
// ============================================================
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

const TOPICS = [
  { // הורה / ילד / נוער
    words: ["בן שלי", "בת שלי", "הבן", "הבת", "הילד", "הילדה", "ילד שלי", "נוער", "מתבגר", "מתבגרת", "בית ספר", "ילדים", "חברתי", "ביישן", "ביישנית", "מופנם", "לא מצליח להתחבר"],
    reflect: ["אני שומעת כמה את דואגת, וזה יפה כל כך 💛 קושי חברתי או חוסר ביטחון בגיל הזה זה בדיוק מקום שאפשר לעבוד איתו — בעדינות ובקצב של הילד/ה.",
      "כמה טוב שאת מחפשת בשבילו/ה 💛 על דברים כאלה קטי עובדת הרבה — לבנות ביטחון וחוסן בלי לחץ, אישית או בקבוצה לנוער."],
    ask: "בן/בת כמה, ומה הכי מדאיג אותך עכשיו?",
    how: "עם ילדים ונוער קטי מתחילה תמיד בשיחה עם ההורה — להבין את התמונה ולבנות יחד את הדרך הנכונה."
  },
  { // כאבים / גוף
    words: ["כאב", "מיגרנ", "כאבים", "בגוף", "פסיכוסומט", "מתח שרירים", "בטן", "לחץ דם", "שינה", "נדודי שינה"],
    reflect: ["אוי, אני שומעת אותך 💛 לגוף יש הרבה פעמים שפה רגשית, וקטי עובדת על השורש הרגשי שמאחורי התסמין — לצד המעקב הרפואי, לא במקומו.",
      "נשמע מתיש, ואני איתך 💛 לא פעם הגוף מחזיק רגש שלא קיבל מקום, ושם בדיוק העבודה של קטי."],
    ask: "כמה זמן זה כבר איתך?",
    how: "קטי עובדת עם NLP ועבודה סומטית, בתהליך קצר וממוקד שנוגע במה שמאחורי התסמין."
  },
  { // מסכים / התמכרות
    words: ["מסך", "מסכים", "טלפון", "התמכר", "משחקים", "גיימינג", "טיקטוק"],
    reflect: ["מובן לגמרי 💛 מאחורי המסך לרוב מסתתר ויסות רגשי שחסר — וכשמחזקים את החוסן, הצורך לברוח למסך פוחת מעצמו.",
      "אני מכירה את זה טוב 💛 המסך הוא בדרך כלל הפתרון, לא הבעיה — הוא ממלא חלל רגשי."],
    ask: "זה בשבילך או בשביל מישהו בבית?",
    how: "קטי עובדת על החוסן הרגשי שמתחת להרגל, וזה מה שמזיז את זה באמת."
  },
  { // טראומה
    words: ["טראומ", "עבר קשה", "פגעו בי", "שכול", "אלימות", "פוסט טראומה", "חרדה מאז"],
    reflect: ["תודה שנתת בי אמון לכתוב את זה 💛 עם דברים כאלה עובדים בעדינות רבה, בקצב שלך ובמקום בטוח — בלי לחפור.",
      "אני מחזיקה איתך את מה שכתבת 💛 יש דרך עדינה ובטוחה לגעת בזה, לאט ובשליטה שלך."],
    ask: "",
    how: "זה מהלב של העבודה של קטי, ונכון לעשות את זה יחד איתה אישית."
  },
  { // חרדה / לחץ / דימוי / תקיעות
    words: ["חרד", "לחץ", "פאניק", "פניקה", "מתח", "תקוע", "תקועה", "דיכא", "עצב", "ביטחון", "דימוי", "פחד", "שפל", "נגמר לי הכוח", "אין לי כוח", "שחוק", "שחוקה", "עייפ", "בודד", "בודדה", "לבד", "קשה לי", "מרגישה", "מרגיש"],
    reflect: ["אני שומעת אותך, וזה אמיץ באמת לכתוב את זה 💛 מה שאת מתארת הוא דפוס — ודפוס אפשר לרכך, הוא לא מי שאת.",
      "תודה ששיתפת, זה לא מובן מאליו 💛 מה שאת מרגישה הגיוני לגמרי, וזה גם נִתן לשינוי.",
      "קשה, ואני איתך בזה 💛 הרבה פעמים מה שמרגיש 'ככה אני תמיד' הוא דפוס נלמד — והמוח יודע ללמוד גם דרך חדשה."],
    ask: "איפה זה הכי מתבטא אצלך — בגוף, במחשבות, בשינה?",
    how: "קטי עובדת על השורש של הדפוס, לא רק להרגיע לרגע — בתהליך קצר וממוקד."
  }
];
const topicOf = (t) => TOPICS.find(x => x.words.some(w => t.includes(w))) || null;

// יום/חלק ביום, או שעה בפורמט של שעה ("ב-10", "10:30", "בשעה 5") — לא כל מספר בהודעה.
const TIME_RE = /(^|[\s,.])(ב?יום )?(ראשון|שני|שלישי|רביעי|חמישי|שישי|מוצ"ש|מוצאי שבת)|מחר|מחרתיים|היום|השבוע|בבוקר|בצהריים|אחה"צ|אחר הצהריים|בערב|בשעה\s*\d|ב-?\s?([01]?\d|2[0-3])\b|\b([01]?\d|2[0-3]):[0-5]\d/;
const BOOKED_RE = /קבעתי|נקבע|נרשמתי|בחרתי (זמן|שעה|מועד)|הזמנתי (שיחה|פגישה)|שריינתי/;
const HESITATE_RE = /אחשוב|אני אחשוב|לא בטוח|לא יודעת|לא יודע|אין לי זמן|יקר|אחר כך|בהמשך|לא עכשיו|אחזור אלי/;
const NO_RE = /^(לא|לא תודה|ממש לא|לא רלוונטי|לא מעוניינ|תודה לא)/;
const YES_RE = /^(כן|בטח|ברור|כמובן|אשמח|מעוניינ|נשמע טוב|למה לא|קדימה|בשמחה|בא לי|רוצה|אוקיי|אוקי|סגור|יאללה)/;

function inviteText() {
  // בלי קישור: מציעים, והקישור נשלח רק כשהאדם אומר שהוא רוצה (ענף ה"כן" למטה)
  return pick([
    "הצעד הבא הכי פשוט: שיחת היכרות קצרה עם קטי (כ-20 דקות, בטלפון או בזום), בלי עלות ובלי התחייבות — להכיר ולהבין מה מתאים לך. רוצה שנקבע?",
    "אם מתאים לך, אפשר לדבר עם קטי בשיחת היכרות קצרה — בלי עלות ובלי התחייבות. בשיחה היא מבינה מה עובר עלייך ואומרת בכנות אם ואיך היא יכולה לעזור. לקבוע לך?"
  ]);
}

function localReply(userText, chat) {
  const t = (userText || "").toLowerCase().trim();
  const has = (...words) => words.some(w => t.includes(w));
  const c = chat || {};
  const turns = Math.floor((c.history?.length || 0) / 2); // כמה פעמים כבר ענינו בשיחה הזו
  const R = (reply, extra = {}) => ({ reply, ended: false, alert: false, human: false, hot: false, infoCard: false, ...extra });
  const invite = (body) => { c.invited = true; return R(`${body}\n\n${inviteText()}`); };

  // ── בטיחות — מצוקה חריפה (קודם כל) ──
  if (has("אובדנ", "לפגוע בעצמי", "לא רוצה לחיות", "להתאבד", "אתאבד", "פגיעה עצמית", "לשים סוף", "אין טעם לחיות", "רוצה למות")) {
    return R("אני ממש שמחה שכתבת, ואני רוצה שתדעי שאת לא לבד 💛 מה שאת מרגישה חשוב, וקטי תחזור אלייך אישית בהקדם. אם זה דחוף או קשה מאוד ברגע זה — ער\"ן זמינים 24/7 בטלפון 1201. את יקרה, ומגיע לך תמיכה עכשיו.", { alert: true, human: true });
  }
  // ── בקשה לדבר עם אדם ──
  if (has("לדבר עם קטי", "לדבר עם קיטי", "בן אדם", "בנאדם", "בן-אדם", "אנושי", "לדבר עם מישהו", "נציג", "שקטי תתקשר", "תתקשרי אליי", "שיחזרו אליי")) {
    return R(pick([
      "בטח 💛 אני מעבירה לקטי שתחזור אלייך אישית. אם נוח לך, כתבי לי איזה יום ושעה מתאימים, או תפסי זמן כאן:\n" + CALENDLY,
      "כמובן 🙏 אני מסמנת לקטי שתחזור אלייך בעצמה. אפשר גם לבחור זמן שנוח לך, והיא כבר תהיה מוכנה:\n" + CALENDLY
    ]), { human: true });
  }
  // ── "את בוט?" ──
  if (has("את בוט", "זה בוט", "אתה בוט", "רובוט", "מי מדבר", "מי זה")) {
    return R("אני המענה הראשוני של קטי — כאן כדי להקשיב לך ולחבר אותך אליה אישית 💛 ספרי לי, מה מביא אותך?");
  }

  // ── אחרי שהזמנו לשיחת היכרות: סוגרים ──
  if (c.invited) {
    if (BOOKED_RE.test(t)) {
      c.booked = true;
      return R("מעולה, איזה כיף 💛 קטי תתכונן לשיחה ותהיה איתך בזמן שבחרת. אם יעלה משהו לפני — אני כאן.", { ended: true, hot: true });
    }
    if (NO_RE.test(t)) { c.declined = true; return R("בסדר גמור, ותודה שכתבת 🙏 אם תרצי בהמשך — את תמיד מוזמנת לחזור לכאן. שיהיה לך יום טוב 💛", { ended: true }); }
    if (has("מחיר", "כמה עולה", "עלות", "תשלום", "כמה זה", "כמה כסף")) {
      return R(`שאלה במקום 🙏 שיחת ההיכרות עצמה בלי עלות. המחיר של התהליך מותאם אישית — לפי מה שנכון לך — וקטי עוברת על זה יחד איתך בשיחה, בשקיפות מלאה.\n\nלבחירת זמן: ${CALENDLY}\nאו כתבי לי יום ושעה ואעביר לקטי.`);
    }
    if (HESITATE_RE.test(t)) {
      // followup: תזכורת עדינה אחת בעוד שבוע (session.js מתזמן ושולח)
      if (c.softened) return R("בטח, קחי את הזמן 💛 אני כאן כשתרצי.", { ended: true, followup: true });
      c.softened = true;
      return R("לגמרי מובן, ואין שום לחץ 💛 שיחת ההיכרות היא רק כדי להכיר ולהבין אם זה בכלל מתאים — בלי התחייבות. אם נוח יותר, אפשר גם לקבוע לשבוע הבא. רוצה שאשמור לך מקום?", { followup: true });
    }
    if (TIME_RE.test(t) && t.length <= 90) {
      c.proposed = true;
      return R("רשמתי ✔️ העברתי לקטי את הזמן שנוח לך, והיא תחזור אלייך לאשר. תודה, ונתראה 💛", { hot: true });
    }
    if (YES_RE.test(t) && t.length <= 45) {
      return R(`מעולה 💛 אפשר לבחור כאן זמן שנוח לך: ${CALENDLY}\nאו לכתוב לי יום ושעה, ואעביר לקטי.`);
    }
  }

  // ── מחיר (לפני שהזמנו) ──
  if (has("מחיר", "כמה עולה", "עלות", "תשלום", "כמה זה", "כמה כסף", "מחירון")) {
    return invite("שאלה במקום 🙏 אין מחיר אחד — התהליך נבנה לפי מה שנכון לך, וקטי עוברת על זה יחד איתך בשיחת ההיכרות.");
  }
  // ── הסכמה קצרה / רוצים לקבוע ──
  if ((t.length <= 45 && YES_RE.test(t)) || has("לקבוע", "לתאם", "פגישה", "שיחת היכרות", "מתי אפשר")) {
    return invite("איזה יופי שאת פותחת לזה דלת 💛");
  }
  // ── סיפור לפי נושא: שיקוף → שאלה אחת → הזמנה ──
  const found = topicOf(t);
  if (found) {
    const first = !c.topic;
    c.topic = TOPICS.indexOf(found);
    // הודעה ראשונה שכבר מספרת הרבה — לא שואלים עוד, משקפים ומזמינים.
    if (turns === 0 && found.ask && t.length < 70) return R(`${pick(found.reflect)}\n\n${found.ask}`);
    return invite(`${first ? pick(found.reflect) : "תודה שאת מספרת לי 💛"} ${found.how}`);
  }

  // ── איש/אשת מקצוע / הצעת שיתוף פעולה — לא תסריט לידים, מעבירים לקטי ──
  if (has("שיתוף פעולה", "לשתף פעולה", "אני מטפלת", "אני מטפל ", "אני מאמנת", "אני מאמן ", "אני יועצת", "קולגה", "עמית למקצוע", "להציע לך", "הצעה עסקית")) {
    return R("תודה שפנית 🙏 העברתי את ההודעה לקטי, והיא תחזור אלייך בעצמה.", { human: true });
  }

  // ── "מה זה / מה את עושה / ראיתי אותך" ──
  if (has("שיטה", "מה את עוש", "מה את מעביר", "מה זה", "מה הפעילות", "ראיתי אותך", "ראיתי את המודעה", "ראיתי את הפרסום", "פייסבוק", "אינסטגרם", "סדנ", "טיפול", "אימון", "ליווי", "במה את עוסקת", "פרטים", "אשמח לשמוע")) {
    if (turns >= 1) return invite("CureMindset זו עבודה רגשית שבונה חוסן — NLP ועבודה סומטית, בתהליך קצר שנוגע בשורש ולא רק בסימפטום.");
    return R("כיף שפנית 💛 CureMindset זו עבודה רגשית שבונה חוסן — שילוב של NLP ועבודה סומטית, שנוגע בשורש של הדפוס ולא רק בסימפטום. תהליך קצר שמחזק ביטחון, רוגע ודימוי עצמי.\n\nספרי לי — זה בשבילך, או בשביל מישהו קרוב?");
  }

  // ── ברכה בלבד ──
  if (has("היי", "הי", "שלום", "בוקר טוב", "ערב טוב", "מה נשמע", "הלו", "אהלן") && t.length <= 25) {
    return R(pick([
      "היי, כמה טוב שכתבת 💛 אני המענה של קטי שגב. ספרי לי בכמה מילים מה מביא אותך — משהו שאת מרגישה בעצמך, או בשביל מישהו קרוב?",
      "היי 💛 שמחה שפנית. מה גרם לך לכתוב היום — משהו שלך, או של מישהו קרוב?"
    ]));
  }

  // ── שאלה שאין לנו עליה תשובה בטקסטים — לא מעמידים פנים: מעבירים לקטי ומסמנים לה ──
  if (/[?？]/.test(t) || /^(איפה|מתי|איך|האם|באיזה|באיזו|מי |למי|למה|זה ב|זה גם|יש לך|יש אפשרות|אפשר ל|את עובדת|את מקבלת|עד איזה|מאיזה גיל|לאיזה גיל|כמה פגישות|כמה זמן)/.test(t)) {
    return R(`שאלה טובה 🙏 את זה אני רוצה שקטי תענה לך בעצמה, בדיוק — העברתי לה, והיא תחזור אלייך.
ואם נוח לך כבר עכשיו לבחור זמן לשיחת היכרות קצרה (בלי עלות): ${CALENDLY}`, { human: true, unanswered: true });
  }

  // ── ברירת מחדל ──
  if (turns === 0) return R("שמחה שפנית 💛 ספרי לי במילים שלך מה מביא אותך — ונמצא יחד את הצעד הנכון.");
  if (!c.invited) {
    if (c.topic != null) return invite(`תודה שאת משתפת 💛 ${TOPICS[c.topic].how}`);
    // סיפרו משהו (הודעה ארוכה) — משקפים בעדינות; הודעה קצרה שלא הבנו — לא מעמידים פנים שהבנו.
    return invite(t.length > 60 ? "תודה שאת משתפת 💛 נשמע שזה חשוב לך, וזה בדיוק המקום לדבר על זה עם קטי." : "תודה 🙏 הדרך הכי טובה להבין מה נכון לך היא שיחה קצרה עם קטי.");
  }
  return R("אני כאן 💛 אם נוח לך, כתבי לי יום ושעה לשיחה קצרה עם קטי — או בחרי זמן כאן:\n" + CALENDLY);
}

// ── OpenAI (אופציונלי) ──
// אין "OpenAI חינמי" ל-API: בלי קרדיט OpenAI מחזיר 429. לכן המערכת עובדת כברירת מחדל
// במצב "טקסטים" — המנוע המקומי בשיטת CureMindset (חינמי, בלי מפתח). אם יש מפתח עם
// קרדיט, היא עוברת לבד ל-OpenAI. "מפסק" (circuit breaker): אחרי כשל קרדיט/מפתח לא
// מנסים שוב 30 דקות — כדי שכל הודעה לא תחכה לכשל לפני שהיא עונה.
const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.MODEL && /^gpt|^o\d/i.test(process.env.MODEL) ? process.env.MODEL : "gpt-4o-mini";
const AI_MODE = (process.env.AI_MODE || "auto").toLowerCase(); // auto | texts
const ai = { downUntil: 0, reason: API_KEY ? "" : "no-key" };

export function aiState() {
  if (AI_MODE === "texts") return { mode: "texts", reason: "forced" };
  if (claudeAvailable()) return { mode: "claude", reason: "" };
  if (!API_KEY) return { mode: "texts", reason: "no-key" };
  if (ai.downUntil > Date.now()) return { mode: "texts", reason: ai.reason || "unavailable" };
  return { mode: "openai", reason: "" };
}

function tripBreaker(message) {
  const m = String(message || "");
  const reason = /insufficient_quota|no credits|billing|\b429\b/i.test(m) ? "no-credit"
    : /\b401\b|invalid_api_key|Incorrect API key/i.test(m) ? "bad-key" : "error";
  ai.reason = reason;
  ai.downUntil = Date.now() + (reason === "error" ? 2 : 30) * 60 * 1000;
  console.log(`[brain] OpenAI לא זמין (${reason}) — עונים במנוע הטקסטים`);
}

export async function diagnoseOpenAI() {
  if (!API_KEY) { console.log("[diag] אין OPENAI_API_KEY — עובדים במצב טקסטים (חינמי)"); return; }
  try {
    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, max_tokens: 1, messages: [{ role: "user", content: "hi" }] })
    });
    if (r.ok) { ai.downUntil = 0; console.log("[diag] ✅ OpenAI פעיל — יש קרדיט"); }
    else { const b = await r.text(); tripBreaker(`${r.status} ${b}`); console.log(`[diag] OpenAI: HTTP ${r.status} | ${b.slice(0, 160)}`); }
  } catch (e) { console.log("[diag] OpenAI שגיאה:", e.message); }
}

async function callOpenAI(systemPrompt, messages) {
  if (aiState().mode !== "openai") throw new Error("openai-skipped");
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${API_KEY}` },
      body: JSON.stringify({ model: MODEL, max_tokens: 600, temperature: 0.7, messages: [{ role: "system", content: systemPrompt }, ...messages] })
    });
    if (!res.ok) { const body = await res.text(); throw new Error(`HTTP ${res.status}: ${body.slice(0, 300)}`); }
    const data = await res.json();
    const text = (data.choices?.[0]?.message?.content || "").trim();
    if (!text) throw new Error("empty response");
    return text;
  } catch (err) {
    if (err.message !== "openai-skipped") tripBreaker(err.message);
    throw err;
  }
}

/** AI אמיתי: קודם Claude (אם יש מפתח), אחרת OpenAI (אם יש קרדיט). זורק אם אף אחד לא זמין. */
async function callAI(systemPrompt, messages) {
  if (AI_MODE === "texts") throw new Error("texts-mode");
  if (claudeAvailable()) {
    try { return await callClaude(systemPrompt, messages); }
    catch (e) { console.log("[brain] Claude נכשל — מנסים OpenAI / טקסטים:", String(e.message).slice(0, 80)); }
  }
  return callOpenAI(systemPrompt, messages);
}

/** טקסט חופשי מ-OpenAI (למשל יצירת שאלות ותשובות). זורק שגיאה אם אין קרדיט. */
/** מאיפה הגיע הפונה (מודעה / אתר / קישור) — כדי ש-Claude לא ישאל "איך הגעת" את מי שכבר ידוע מאיפה הגיע. */
function sourceNote(src) {
  if (!src || src.kind === "direct") return "";
  if (src.kind === "ad") return `\n\n## מקור הפנייה הזו\nהפונה הגיע/ה דרך ${src.label}. אל תשאלי איך הגיעו — כבר ידוע. אפשר להתייחס לזה בעדינות, בניסוח משלך שמשתנה משיחה לשיחה.`;
  if (src.kind === "outreach") return `\n\n## השיחה הזו התחילה מאיתנו\nפנינו לעסק "${src.company || ""}"${src.sector ? ` (תחום: ${src.sector}${src.city ? `, ${src.city}` : ""})` : ""} בהודעה הזו:\n"${src.opener || ""}"\nאם עונים בעניין — המשיכי בטבעיות: הביני מה העסק עושה ואיזה לקוחות הוא רוצה להשיג (תחום, אזור), והציעי דמו בשיחת התאמה קצרה שבה נראה לו לידים אמיתיים מהתחום שלו ואיך הסוכן עונה בשמו בוואטסאפ 24 שעות. אם לא מעוניינים או מבקשים להסיר — תודה קצרה, בלי לשכנע, והוסיפי בשורה נפרדת [[END]].`;
  if (src.kind === "site") return "\n\n## מקור הפנייה הזו\nהפונה הגיע/ה מכפתור באתר. אל תשאלי איך הגיעו.";
  return "";
}

export async function aiText(systemPrompt, userText) {
  return callAI(systemPrompt, [{ role: "user", content: userText }]);
}

/** שלב הליד (ל-HubSpot ולפאנל): new | invited | hesitant | hot | declined */
function stageOf(chat, out) {
  if (chat.declined) return "declined";
  if (out.hot || chat.booked || chat.proposed) return "hot";
  if (out.followup) return "hesitant";
  if (chat.invited) return "invited";
  return "new";
}

const MAX_TURNS = 10;
const TTL_MS = 48 * 60 * 60 * 1000;

/**
 * מוח נפרד לכל חיבור וואטסאפ (כל משתמש/ת במערכת): זיכרון שיחות, השהיות, מונים ולידים
 * משלו — כך שני חיבורים לעולם לא מתערבבים.
 */
export function createBrain(getProfile = () => null) {
  const chats = new Map();
  let globalPause = false;
  let handled = 0;
  const flagged = [];

  function getChat(jid) {
    const now = Date.now();
    for (const [k, v] of chats) if (now - v.updated > TTL_MS) chats.delete(k);
    if (!chats.has(jid)) chats.set(jid, { history: [], updated: now, pausedUntil: 0, infoSent: false });
    return chats.get(jid);
  }
  function remember(chat, userText, reply) {
    chat.history.push({ role: "user", content: userText });
    chat.history.push({ role: "assistant", content: reply });
    if (chat.history.length > MAX_TURNS * 2) chat.history = chat.history.slice(-MAX_TURNS * 2);
    chat.updated = Date.now();
  }

  const brain = {
    isPaused: (jid) => getChat(jid).pausedUntil > Date.now(),
    pause: (jid, hours = 12) => { getChat(jid).pausedUntil = Date.now() + hours * 3600 * 1000; },
    resetChat: (jid) => { chats.delete(jid); },
    /** אחרי תזכורת: השיחה כבר "אחרי הזמנה", כך ש"שלישי בערב" ייקלט כזמן לשיחת היכרות. */
    /** הודעת המשך יזומה לפונה שלא קיבל/ה מענה: Claude כותב לפי מה שהפונה כתב/ה ולפי פרטי העסק. */
    async writeFollowup(jid, leadTexts) {
      const profile = getProfile() || { kind: "curemindset" };
      const isBiz = profile.kind === "business";
      const said = leadTexts.filter(Boolean).join("\n") || "(שלח/ה הודעה בלי טקסט)";
      const note = `\n\n## המשימה עכשיו\nהפונה כתב/ה לעסק בימים האחרונים (רובם מגיעים ממודעה ממומנת), קיבל/ה רק הודעה אוטומטית, ולא קיבל/ה מענה אמיתי. כתבי הודעת המשך אחת, קצרה (2-3 משפטים) וטבעית, כאילו את ממשיכה את השיחה: התייחסי למה שהפונה עצמו/ה כתב/ה, והניעי לפעולה — שאלה אחת קלה שמקדמת (למשל על העסק או על מה שחיפש/ה), או הצעה לשיחת התאמה קצרה.${isBiz && profile.bookingLink ? ` כאן מותר לצרף בסוף את הקישור לקביעה ${profile.bookingLink}.` : !isBiz ? ` כאן מותר לצרף בסוף את הקישור לקביעה ${CALENDLY}.` : ""} בלי להתנצל באריכות, בלי משפטי שיווק כלליים ובלי סימונים בסוגריים.`;
      const raw = await callAI((isBiz ? businessPrompt(profile) : SYSTEM_PROMPT) + note, [{ role: "user", content: said }]);
      const reply = raw.replace(/\[\[(END|ALERT|HUMAN|HOT|FOLLOWUP)\]\]/g, "").replace(/\*\*(.+?)\*\*/g, "*$1*").replace(/^#+\s*/gm, "").trim();
      const chat = getChat(jid);
      remember(chat, said, reply);
      chat.invited = true;
      return reply;
    },
    /** הודעת פתיחה לעסק מתוך מערכת הלידים. לא נשלחת כאן — רק נכתבת. */
    async writeOutreach(lead) {
      const profile = getProfile() || { kind: "business" };
      const note = `\n\n## המשימה עכשיו: פנייה ראשונה ויזומה לעסק\nהעסק: "${lead.company || "עסק"}"${lead.sector ? `, תחום: ${lead.sector}` : ""}${lead.city ? `, ${lead.city}` : ""}. הוא לא פנה אלינו — זו הפעם הראשונה שאנחנו כותבים לו.\nכתבי הודעת וואטסאפ אחת, קצרה (2-3 משפטים), אישית לתחום שלו, בגוף ראשון בשם שגב מרקטינג:\n- הציגי בקצרה מי אנחנו, ואת מה שבנינו: מערכת שמאתרת כל יום לקוחות פוטנציאליים חדשים לעסקים כמו שלו, וסוכן AI שעונה ללקוחות שלו בוואטסאפ 24 שעות ומוביל אותם לפגישה.\n- קשרי את זה למה שעסק בתחום שלו צריך (בלי להמציא עליו פרטים).\n- סיימי בשאלה קלה אחת: אם רלוונטי שנראה לו דמו קצר.\n- בשורה האחרונה: "אם זה לא רלוונטי, אפשר להשיב הסר ולא נפנה שוב."\nבלי מחירים, בלי קישורים, בלי הבטחות ובלי סימונים בסוגריים.`;
      const raw = await callAI(businessPrompt(profile) + note, [{ role: "user", content: `כתבי את הודעת הפתיחה ל"${lead.company || "העסק"}".` }]);
      return raw.replace(/\[\[[A-Z]+\]\]/g, "").replace(/\*\*(.+?)\*\*/g, "*$1*").replace(/^#+\s*/gm, "").trim();
    },
    setOutreach(jid, info) { const c = getChat(jid); c.source = { kind: "outreach", label: `פנייה יזומה · ${info.company || ""}`, ...info }; c.updated = Date.now(); },
    markInvited: (jid) => { const c = getChat(jid); c.invited = true; c.softened = true; c.updated = Date.now(); },
    pauseAll: (v) => { globalPause = !!v; },
    isGloballyPaused: () => globalPause,
    countHandled: () => { handled++; },
    /** kind: "alert" (מצוקה) | "human" (ביקשו אדם) | "unanswered" (לא הייתה תשובה בטקסטים) */
    flag(from, text, alert, kind) {
      flagged.unshift({ from, text, alert: !!alert, kind: kind || (alert ? "alert" : "human"), at: Date.now() });
      if (flagged.length > 30) flagged.pop();
    },
    stats: () => ({ activeChats: chats.size, handled }),
    recentActivity() {
      const day = Date.now() - 24 * 3600 * 1000;
      const recent = flagged.filter(f => f.at > day);
      return { activeChats: chats.size, handled, hot: recent.filter(f => f.kind === "human" || f.kind === "hot").length, alerts: recent.filter(f => f.alert).length, unanswered: recent.filter(f => f.kind === "unanswered").length, flagged: recent };
    },

    async thinkAsOwner(jid, userText, systemPrompt, context) {
      const chat = getChat(jid);
      try {
        const reply = await callAI(systemPrompt + "\n\n" + context, [...chat.history, { role: "user", content: userText }]);
        remember(chat, userText, reply);
        return reply;
      } catch { return null; }
    },

    /** @returns {{reply:string, ended:boolean, alert:boolean, human:boolean, infoCard:boolean}} */
    async think(jid, userText, meta = {}) {
      const chat = getChat(jid);
      if (meta.source && (!chat.source || meta.source.kind === "ad")) chat.source = meta.source;
      // לכל חיבור הפרופיל שלו: השיטה של קטי, או עסק אחר שעונה לפי הטקסטים של בעליו.
      const profile = getProfile() || { kind: "curemindset" };
      const isBiz = profile.kind === "business";

      // ── קודם מבינים מה זו ההודעה: ספאם / פרסום של עסק / פנייה אמיתית ──
      const R = (reply, extra = {}) => ({ reply, ended: false, alert: false, human: false, infoCard: false, ...extra });
      const site = isBiz ? (profile.website || profile.bookingLink || "") : SITE;
      const booking = isBiz ? (profile.bookingLink || "") : CALENDLY;
      // בשיחה שכבר מתנהלת (הבוט ענה והאדם ממשיך לכתוב) — לא מסווגים כספאם/פרסום.
      // אדם אמיתי באמצע שיחה יכול לשלוח הודעה ארוכה עם קישורים, וזה לא סיבה להפסיק לענות לו.
      const ongoing = (!chat.promoAsked && chat.history.length >= 2) || chat.source?.kind === "outreach";
      // לעסק אחר: מילים מהפרופיל (סוג העסק, שירותים, בעיות שלקוחות מגיעים איתן) גם מסמנות רלוונטיות.
      const bizWords = isBiz ? [...new Set(`${profile.businessType || ""} ${profile.services || ""} ${profile.problems || ""}`.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 4))] : [];
      const kind = ongoing ? "normal" : classifyMessage(userText, bizWords);
      if (chat.promoAsked && !chat.promoResolved) {
        // שאלנו "זה בעקבות עניין בשירות?" — עכשיו מקשיבים לתשובה
        if (isYes(userText)) {
          chat.promoResolved = true;
          const reply = isBiz
            ? `מעולה 🙂${site ? `\nכל הפרטים כאן: ${site}` : ""}${booking && booking !== site ? `\nולקביעה: ${booking}` : ""}`
            : `מעולה 💛 כאן אפשר לקרוא עוד על הדרך שלי: ${SITE}\nואם מתאים לך, אפשר לקבוע שיחת היכרות קצרה, בלי עלות ובלי התחייבות:\n${CALENDLY}`;
          remember(chat, userText, reply);
          return R(reply);
        }
        if (isNo(userText)) {
          chat.promoResolved = true;
          remember(chat, userText, "בסדר גמור, תודה ויום טוב 🙏");
          return R("בסדר גמור, תודה ויום טוב 🙏", { ended: true });
        }
        if (kind !== "normal") return { reply: "", ignore: true, reason: "פרסום — כבר שאלנו פעם אחת, לא ממשיכים" };
        chat.promoResolved = true; // כתבו משהו אמיתי — ממשיכים כרגיל
      }
      if (kind === "spam") return { reply: "", ignore: true, reason: "נראה כמו ספאם או דיוור — לא עונים" };
      if (kind === "auto") return { reply: "", ignore: true, reason: "הודעה אוטומטית / שליח / קוד אימות — לא עונים" };
      // פרסום / הצעת שירות / הודעה שלא קשורה לעסק — מסננים ולא עונים (נשאר לבעלים לראות בוואטסאפ).
      if (kind === "promo") return { reply: "", ignore: true, reason: "פרסום / הצעת שירות — לא עונים" };
      // "לא קשור" לפי מילים בלבד טועה לפעמים (פונה אמיתי שכותב במילים שלו). כש-Claude זמין — הוא מחליט.
      const judge = kind === "irrelevant" && claudeAvailable();
      if (kind === "irrelevant" && !judge) return { reply: "", ignore: true, reason: "לא קשור לפעילות העסק — לא עונים" };
      // ── מחכים לאדם: ברכה חוזרת ("היי" שוב) או אותה הודעה שוב — הבוט כבר ענה ומחכה, לא עונה שוב ──
      const GREET_ONLY = /^(הי+י*|היי+|שלום|אהלן|הלו|hello|hi+|hey+|בוקר טוב|ערב טוב|צהריים טובים|מה נשמע|מה שלומך|מה קורה)[\s!.?,]*$/i;
      const norm = (x) => String(x || "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().toLowerCase();
      const lastUser = [...chat.history].reverse().find(h => h.role === "user");
      const answeredRecently = chat.history.length && (!chat.updated || Date.now() - chat.updated < 12 * 3600 * 1000);
      if (answeredRecently && (GREET_ONLY.test(userText.trim()) || (lastUser && norm(lastUser.content) === norm(userText)))) {
        return { reply: "", ignore: true, reason: "כתבו שוב ברכה או אותה הודעה — הבוט כבר ענה ומחכה לתשובה" };
      }
      let raw = "";
      try {
        const judgeNote = judge ? "\n\n## בדיקה להודעה הזו\nאם ההודעה בבירור אינה פנייה של אדם שמתעניין בשירות (פרסומת, הצעת שירות או מכירה לעסק, טעות במספר, הודעה אוטומטית או שיווקית) — כתבי רק [[IGNORE]] ושום דבר אחר. אם יש סיכוי סביר שזה אדם אמיתי שפונה — עני כרגיל." : "";
        raw = await callAI((isBiz ? businessPrompt(profile) : SYSTEM_PROMPT) + sourceNote(chat.source) + judgeNote, [...chat.history, { role: "user", content: userText }]);
        if (/\[\[IGNORE\]\]/.test(raw)) return { reply: "", ignore: true, reason: "Claude קבע שזו לא פנייה של מתעניין (פרסום / טעות) — לא עונים" };
      } catch {
        // כשיש מפתח Claude ורק הבקשה הזו נכשלה — לא עוברים לטקסטים מוכנים (נשמע רובוטי, שולח קישורים).
        // הודעה ראשונה: ברכה קצרה ושאלה. אחר כך: פעם אחת "העברתי", ומשם שקט — קטי ממשיכה.
        if (claudeState().reason !== "no-key") {
          if (!chat.history.length) {
            const hi = isBiz ? `היי, תודה שפנית${profile.businessName ? " ל" + profile.businessName : ""}. במה אפשר לעזור?` : "היי, תודה שפנית. במה אפשר לעזור?";
            remember(chat, userText, hi);
            return R(hi);
          }
          if (chat.handedOff) return { reply: "", ignore: true, reason: "Claude לא זמין כרגע — השיחה הועברה אלייך" };
          chat.handedOff = true;
          const pass = isBiz ? "תודה, העברתי את ההודעה ויחזרו אלייך בהקדם." : "תודה, העברתי לקטי והיא תחזור אלייך בהקדם.";
          remember(chat, userText, pass);
          return R(pass, { human: true });
        }
        let local = isBiz ? businessReply(profile, userText, chat) : localReply(userText, chat);
        // אף פעם לא שולחים את אותה תשובה פעמיים ברצף (זה נשמע כמו רובוט תקוע):
        // בפעם השנייה מעבירים לקטי פעם אחת, ואחר כך שותקים ומשאירים לה.
        const lastBot = [...(chat.history || [])].reverse().find(h => h.role === "assistant")?.content;
        if (lastBot && local.reply && local.reply === lastBot && !local.alert) {
          if (chat.handedOff) return { reply: "", ignore: true, reason: "התשובה הייתה חוזרת על עצמה — השיחה הועברה אלייך" };
          chat.handedOff = true;
          local = { ...local, reply: "אני מעבירה את השיחה לקטי, והיא תחזור אלייך אישית בהקדם 🙏", human: true };
        }
        if (local.infoCard && chat.infoSent) local.infoCard = false;
        else if (local.infoCard) chat.infoSent = true;
        remember(chat, userText, local.reply);
        return { ...local, stage: stageOf(chat, local) };
      }
      const ended = raw.includes("[[END]]");
      const alert = raw.includes("[[ALERT]]");
      const human = raw.includes("[[HUMAN]]");
      const hot = raw.includes("[[HOT]]");
      const followup = raw.includes("[[FOLLOWUP]]");
      const reply = raw.replace(/\[\[(END|ALERT|HUMAN|HOT|FOLLOWUP)\]\]/g, "")
        .replace(/\*\*(.+?)\*\*/g, "*$1*")   // הדגשה בסגנון וואטסאפ, לא markdown
        .replace(/^#+\s*/gm, "")
        .trim();
      remember(chat, userText, reply);
      let infoCard = false;
      if (ended && !chat.infoSent) { infoCard = true; chat.infoSent = true; }
      if (/שיחת היכרות|calendly/i.test(reply)) chat.invited = true;
      if (hot) chat.proposed = true;
      return { reply, ended, alert, human, hot, followup, infoCard, stage: stageOf(chat, { hot, followup }) };
    }
  };
  return brain;
}
