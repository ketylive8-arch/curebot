// מנוי הבוט: 7 ימי ניסיון שנספרים מהחיבור לוואטסאפ, ואז תשלום חודשי. חל רק על חיבורים עם billing (נרשמים במסלול "bot") —
// חיבורים קיימים לא מושפעים.
export const TRIAL_DAYS = 7;
export const TRIAL_REPLIES = 100;
export const MONTH_REPLIES = 1200;
export const PAID_DAYS = 30;
export const PRICE_ILS = 349; // המחיר הסופי שהלקוח משלם. חייב להיות זהה לסכום בקישור של Grow
// SUMIT (כרטיס אשראי) או PayPal מחוברים: כל התשלומים דרכם, לבד, והדרכים הידניות ו-Grow לא מוצגים יותר.
const ok = (k) => /^[\w-]{10,200}$/.test(String(process.env[k] || "").trim());
export const PP = ok("PAYPAL_CLIENT_ID") && ok("PAYPAL_SECRET") && String(process.env.PAYPAL_ENV || "").trim() !== "sandbox";
// SUMIT נפתח ללקוחות רק עם SUMIT_ENV=live. לפני כן רק חשבון הבדיקה משלם שם.
export const SM = /^\d{3,15}$/.test(String(process.env.SUMIT_COMPANY_ID || "").trim()) && ok("SUMIT_API_KEY") && String(process.env.SUMIT_ENV || "").trim() === "live";
export const SELF = PP || SM;
// Grow פתוח ללקוחות. ליד PayPal הוא כפתור הכרטיס, אלא אם SUMIT מחובר.
const GROW_LIVE = [process.env.GROW_USER_ID, process.env.GROW_PAGE_CODE].every(v => /^[\w-]{4,80}$/.test(String(v || "").trim())) && String(process.env.GROW_ENV || "").trim() !== "sandbox";
export const GR = PP && !SM && GROW_LIVE, CARD = SM || GR;
// תשלום באשראי: קישור הוראת קבע ב-Grow. הם מחייבים כל חודש לבד, אבל עצירה והחזר עושים אצלם ידנית.
export const CARD_URL = !SELF && /^https:\/\/pay\.grow\.link\/[\w~-]+$/.test(process.env.CARD_URL || "") ? process.env.CARD_URL : "";
// כניסת בדיקה חד-פעמית של המנהלת. הקישור של Grow מוצג רק כשאין SUMIT או PayPal.
export const TEST_PRICE = 1;
export const TEST_URL = "https://pay.grow.link/NDcyNjY~1e50d0563954fa5ee8380c13eda08710-NDUyNzU5MQ";
export const SITE = process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || "https://curebot-whatsapp.onrender.com";
// תשלום אוטומטי מלא דרך Grow (grow.js): הלקוח משלם מהאזור האישי, ולא מקישור קבוע.
export const AUTO = !SELF && GROW_LIVE;
const AUTO_BIT = AUTO && !!process.env.GROW_PAGE_CODE_ONCE;
export const priceOf = (t) => t?.test ? TEST_PRICE : PRICE_ILS;
// תשלום בביט: המספר שאליו מעבירים. ריק = לא מוצג.
export const BIT_PHONE = !SELF && /^05\d{8}$/.test((process.env.BIT_PHONE || "").replace(/\D/g, "")) ? process.env.BIT_PHONE.replace(/\D/g, "") : "";
// הקישור האישי מתוך קוד ה-QR של ביט. כשהוא קיים מציגים קוד וקישור, ולא את מספר הטלפון.
export const BIT_URL = !SELF && /^https:\/\/www\.bitpay\.co\.il\/app\/me\/[\w-]+$/.test(process.env.BIT_URL || "") ? process.env.BIT_URL : "";
// הסכום בקישור paypal.me נקבע תמיד לפי המחיר כאן.
export const PAYMENT_URL = !SELF && /^https:\/\//.test(process.env.PAYMENT_URL || "") ? process.env.PAYMENT_URL.replace(/^(https:\/\/paypal\.me\/[\w.-]+)(\/.*)?$/, `$1/${PRICE_ILS}ILS`) : "";
export const SINGLE_PLAN = process.env.SINGLE_PLAN !== "0"; // "0" מחזיר את ארבעת מסלולי הלידים לדף ההרשמה
export const BOT_PLAN = {
  id: "bot", name: "סמי, בוט לוואטסאפ", price: PRICE_ILS, leads: 0,
  features: [`${TRIAL_DAYS} ימים חינם, ללא התחייבות`, `ואז ${PRICE_ILS} ₪ לחודש, מחיר סופי`, "סמי עונה ללקוחות יום ולילה", "מבטלים בכל רגע"]
};
const LIVE_GRACE = 11; // כש-Grow מדווחים על כל חיוב: הם מנסים שוב עד 10 ימים לפני שמוותרים
const GRACE_DAYS = 3; // החיוב החודשי נקלט לפעמים מעט אחרי סוף התקופה
const DAY = 24 * 3600 * 1000;
// since: 0 = אושר ועוד לא חיבר וואטסאפ. ימי הניסיון מתחילים בחיבור הראשון.
export const newBilling = (now = Date.now()) => ({ since: now, used: 0, paidUntil: 0 });

/** החודש ה-n אחרי תאריך העוגן, באותו יום בחודש (או ביום האחרון שלו), כמו שהוראת קבע מחויבת. */
export function addMonths(anchor, n) {
  const d = new Date(anchor), day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.getTime();
}

export function billingState(t, now = Date.now()) {
  const b = t?.billing;
  if (!b) return null; // לא במנוי — בלי הגבלה
  if (b.canceled) return { state: "canceled", paid: false, until: b.canceled.at, used: b.used, limit: b.used, open: false, refund: b.canceled.refund, refunded: !!b.canceled.refunded, card: !!b.canceled.card };
  const paid = b.paidUntil > 0;
  if (!paid && !b.since) return { state: "ready", paid, until: 0, used: b.used, limit: TRIAL_REPLIES, auto: false, open: true };
  const until = paid ? b.paidUntil : b.since + TRIAL_DAYS * DAY;
  const limit = paid ? MONTH_REPLIES : TRIAL_REPLIES;
  const auto = b.via === "card";
  if (paid && b.pastDue) return { state: "past_due", paid, until, used: b.used, limit, auto, open: false };
  const state = now >= until + (auto ? (b.live ? LIVE_GRACE : GRACE_DAYS) * DAY : 0) ? (paid ? "expired" : "trial_over") : b.used >= limit ? "cap" : paid ? "active" : "trial";
  return { state, paid, until, used: b.used, limit, auto, open: state === "trial" || state === "active" };
}
/** החזר יחסי בביטול: המחיר × הימים המלאים שנותרו ÷ ימי התקופה. בניסיון או אחרי הסיום אין מה להחזיר. */
export function refundOf(t, now = Date.now()) {
  const b = t?.billing;
  if (t?.test) return b?.paidUntil > now && !b.canceled ? { days: PAID_DAYS, amount: b.history?.filter(x => x.type === "paid").at(-1)?.amount || TEST_PRICE } : { days: 0, amount: 0 }; // בבדיקה מחזירים הכל
  if (b?.periodStart && !b.canceled) { // הוראת קבע (גם אחרי שהכרטיס הוסר): לפי התקופה האמיתית (28 עד 31 ימים). יום שהתחיל נחשב
    const total = Math.round((b.paidUntil - b.periodStart) / DAY);
    if (total <= 0) return { days: 0, amount: 0 };
    const start = b.periodStart + (b.free || 0), raw = Math.ceil((now - start) / DAY), used = Math.min(total, now < start ? raw : Math.max(1, raw)); // free: ימי ניסיון שנשארו כשהכרטיס חויב
    const days = b.free && b.months > 1 ? total - used : Math.min(total, total - used); // בחודש הראשון לא יותר ממה ששולם
    return { days, amount: Math.round(PRICE_ILS * days / total * 100) / 100 };
  }
  const left = Math.max(0, Math.floor(((t?.billing?.paidUntil || 0) - Math.max(now, t?.billing?.freeUntil || 0)) / DAY)); // ימי ניסיון חינם לא נכנסים להחזר
  return t?.billing?.canceled ? { days: 0, amount: 0 } : { days: left, amount: Math.round(PRICE_ILS * left / PAID_DAYS * 100) / 100 };
}
export const blockReason = (t, now) => {
  const s = billingState(t, now);
  if (!s || s.open) return "";
  return s.state === "past_due" ? "החיוב החודשי לא עבר" : s.state === "canceled" ? "המנוי בוטל" : s.state === "cap" ? "הגעתם לגבול השימוש" : s.state === "expired" ? "המנוי הסתיים" : "תקופת הניסיון הסתיימה";
};

/** כמה ימים בלוח השנה (שעון ישראל) נשארו עד התאריך: 0 = היום, 1 = מחר. */
const ilDay = (n) => Date.parse(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(n)) / DAY;
export const daysLeft = (end, now = Date.now()) => Math.round(ilDay(end) - ilDay(now));
export const periodEnd = (t) => t.billing.paidUntil || t.billing.since + TRIAL_DAYS * DAY;
export const REMIND_DAYS = 2;
/** תזכורת אחת, יומיים לפני הסוף, בשעות היום בישראל. */
export function reminderDue(t, now = Date.now()) {
  const b = t?.billing;
  if (!b || b.canceled || t.approved === false || t.test) return false;
  // מנוי בביט או ב-PayPal לא מתחדש לבד, ולכן גם לפני סוף כל חודש נשלחת תזכורת. הוראת קבע באשראי מתחדשת לבד.
  if (b.paidUntil ? b.via === "card" || b.pastDue || b.claimedAt || b.reminded === b.paidUntil : b.reminded) return false;
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Jerusalem" }).format(now));
  const end = periodEnd(t);
  return daysLeft(end, now) <= REMIND_DAYS && now < end && hour >= 9 && hour < 20;
}
/** הודעה אחת כשהניסיון או החודש ששולם נגמרו וסמי הפסיק לענות. רק ביומיים הראשונים, בשעות היום. */
export function endedDue(t, now = Date.now()) {
  const b = t?.billing;
  if (!b || t.approved === false || t.test || b.claimedAt || (b.again && !b.paidUntil)) return false;
  const s = billingState(t, now), end = periodEnd(t);
  if (!["trial_over", "expired"].includes(s.state) || b.ended === end || now - end > 2 * DAY + (s.auto ? LIVE_GRACE * DAY : 0)) return false;
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Jerusalem" }).format(now));
  return hour >= 9 && hour < 20;
}
export const endedText = (t, payUrl = PAYMENT_URL, site = "") => `היי ${t.contact?.name || ""}, כאן סמי.\n${t.billing.paidUntil ? `החודש ששולם ל-${t.name} הסתיים` : `ימי הניסיון של ${t.name} הסתיימו`}, והפסקתי לענות ללקוחות. שום דבר לא ירד לבד.\nכדי שאחזור לענות: ${PRICE_ILS} ₪ לחודש, ומבטלים בכל רגע.\n${payLines(payUrl)}${site ? `\nלאזור האישי: ${site}/login` : ""}`;
/** הודעה ללקוח שמתקרב לגבול השימוש (80) או הגיע אליו (100). */
export function usageText(t, level, s, payUrl = PAYMENT_URL) {
  const hi = `היי ${t.contact?.name || ""}, כאן סמי.`, date = new Date(s.until).toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" });
  if (level < 100) return `${hi} עבדתי הרבה ${s.paid ? "החודש" : "בימי הניסיון"} אצל ${t.name}, ואנחנו מתקרבים לגבול השימוש. נשארו ${(s.limit - s.used).toLocaleString("he-IL")} תשובות עד ${date}.\nכשנגיע לגבול אפסיק לענות. אין חיוב נוסף.`;
  if (!s.paid) return `${hi} ניצלתם את כל השימוש של ימי הניסיון ב-${t.name}, ולכן הפסקתי לענות ללקוחות.\nכדי שאמשיך עכשיו: ${PRICE_ILS} ₪ לחודש, ומבטלים מתי שרוצים.\n${payLines(payUrl)}`;
  return `${hi} הגענו לגבול השימוש החודשי ב-${t.name}, ולכן הפסקתי לענות ללקוחות. לא חויבתם בתוספת.\n${s.auto ? `אחזור לענות ב-${date}, כשיתחיל חודש חדש.` : "כדי שאמשיך עכשיו, אפשר לשלם על חודש נוסף באזור האישי."}\nצריכים יותר? כתבו לנו: segevmkg@gmail.com`;
}
const payLines = (payUrl) => [
  SELF && payUrl === PAYMENT_URL && `לתשלום ${CARD ? "בכרטיס אשראי" : ""}${CARD && PP ? " או " : ""}${PP ? "ב-PayPal" : ""}, מהאזור האישי: ${SITE}/login`,
  AUTO && payUrl === PAYMENT_URL && `לתשלום באשראי${AUTO_BIT ? " או בביט" : ""}, מהאזור האישי: ${SITE}/login`,
  !AUTO && CARD_URL && payUrl === PAYMENT_URL && `לתשלום באשראי, בהוראת קבע חודשית: ${CARD_URL}`,
  payUrl && (/paypal/i.test(payUrl) ? `לתשלום ב-PayPal: ${payUrl}` : payUrl),
  !AUTO_BIT && (BIT_URL || BIT_PHONE) && payUrl === PAYMENT_URL && `לתשלום בביט: ${PRICE_ILS} ₪ ${BIT_URL ? "בקישור " + BIT_URL : "למספר " + BIT_PHONE}`,
  (payUrl === PAYMENT_URL && (payUrl || (!AUTO && CARD_URL) || (!AUTO_BIT && (BIT_URL || BIT_PHONE)))) && (AUTO_BIT ? "ב-PayPal" : "בביט וב-PayPal") + ' כותבים בהערה את שם העסק. אחרי התשלום לוחצים "שילמתי" באזור האישי.',
].filter(Boolean).join("\n") || "לתשלום כתבו אלינו: segevmkg@gmail.com";
/** אישור ללקוח שהמנוי בוטל. r = מה שחזר מ-cancelBilling. */
export const cancelText = (t, r, site = "") => [`היי ${t.contact?.name || ""}, כאן סמי. המנוי של ${t.name} בוטל, והפסקתי לענות ללקוחות.`,
  r.card && (SELF ? "לא יהיו חיובים נוספים." : "אנחנו עוצרים את הוראת הקבע."),
  r.amount > 0 && `יוחזרו לכם ${r.amount.toFixed(2)} ₪, באותה דרך שבה שילמתם.`,
  r.claimed && "דיווחתם על תשלום שעוד לא אישרנו. נבדוק, ואם הוא נכנס נחזיר אותו.",
  !r.wasPaid && !r.claimed && "לא שילמתם, ולכן אין חיוב.",
  `אפשר לחזור מתי שרוצים, מהאזור האישי:\n${site}/login`].filter(Boolean).join("\n");
const inDays = (n) => n >= 2 ? "בעוד יומיים" : n === 1 ? "מחר" : "היום";
export const reminderText = (t, payUrl = PAYMENT_URL, site = "", now = Date.now()) => `היי ${t.contact?.name || ""}, כאן סמי. אתם לא תוכלו בלעדיי.\n${t.billing?.paidUntil ? `${inDays(daysLeft(periodEnd(t), now))} מסתיים החודש ששולם ל-${t.name}` : `${inDays(daysLeft(periodEnd(t), now))} מסתיימים ימי הניסיון של הבוט של ${t.name}`}.\nכדי שאמשיך לענות ללקוחות: ${PRICE_ILS} ₪ לחודש, בלי התחייבות. אפשר לבטל בכל רגע באזור האישי.\n${payLines(payUrl)}${site ? `\nלאזור האישי: ${site}/login` : ""}`;
