// מנוי הבוט: 4 ימי ניסיון, ואז תשלום חודשי. חל רק על חיבורים עם billing (נרשמים במסלול "bot") —
// חיבורים קיימים לא מושפעים.
export const TRIAL_DAYS = 4;
export const TRIAL_REPLIES = 100;
export const MONTH_REPLIES = 1200;
export const PAID_DAYS = 30;
export const PRICE_ILS = 349; // המחיר הסופי שהלקוח משלם. חייב להיות זהה לסכום בקישור של Grow
// תשלום באשראי: קישור הוראת קבע ב-Grow. הם מחייבים כל חודש לבד, אבל עצירה והחזר עושים אצלם ידנית.
export const CARD_URL = /^https:\/\/pay\.grow\.link\/[\w~-]+$/.test(process.env.CARD_URL || "") ? process.env.CARD_URL : "";
// תשלום בביט: המספר שאליו מעבירים. ריק = לא מוצג.
export const BIT_PHONE = /^05\d{8}$/.test((process.env.BIT_PHONE || "").replace(/\D/g, "")) ? process.env.BIT_PHONE.replace(/\D/g, "") : "";
// הקישור האישי מתוך קוד ה-QR של ביט. כשהוא קיים מציגים קוד וקישור, ולא את מספר הטלפון.
export const BIT_URL = /^https:\/\/www\.bitpay\.co\.il\/app\/me\/[\w-]+$/.test(process.env.BIT_URL || "") ? process.env.BIT_URL : "";
// הסכום בקישור paypal.me נקבע תמיד לפי המחיר כאן.
export const PAYMENT_URL = /^https:\/\//.test(process.env.PAYMENT_URL || "") ? process.env.PAYMENT_URL.replace(/^(https:\/\/paypal\.me\/[\w.-]+)(\/.*)?$/, `$1/${PRICE_ILS}ILS`) : "";
export const SINGLE_PLAN = process.env.SINGLE_PLAN !== "0"; // "0" מחזיר את ארבעת מסלולי הלידים לדף ההרשמה
export const BOT_PLAN = {
  id: "bot", name: "סמי, בוט לוואטסאפ", price: PRICE_ILS, leads: 0,
  features: [`${TRIAL_DAYS} ימי ניסיון, עד ${TRIAL_REPLIES} תשובות`, `ואז ${PRICE_ILS} ₪ לחודש, מחיר סופי`, `עד ${MONTH_REPLIES.toLocaleString("he-IL")} תשובות בחודש`, "בלי התחייבות"]
};
const GRACE_DAYS = 3; // החיוב החודשי נקלט לפעמים מעט אחרי סוף התקופה
const DAY = 24 * 3600 * 1000;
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
  const until = paid ? b.paidUntil : b.since + TRIAL_DAYS * DAY;
  const limit = paid ? MONTH_REPLIES : TRIAL_REPLIES;
  const auto = b.via === "card";
  if (paid && b.pastDue) return { state: "past_due", paid, until, used: b.used, limit, auto, open: false };
  const state = now >= until + (auto ? GRACE_DAYS * DAY : 0) ? (paid ? "expired" : "trial_over") : b.used >= limit ? "cap" : paid ? "active" : "trial";
  return { state, paid, until, used: b.used, limit, auto, open: state === "trial" || state === "active" };
}
/** החזר יחסי בביטול: המחיר × הימים המלאים שנותרו ÷ ימי התקופה. בניסיון או אחרי הסיום אין מה להחזיר. */
export function refundOf(t, now = Date.now()) {
  const b = t?.billing;
  if (b?.via === "card" && b.periodStart && !b.canceled) { // הוראת קבע: לפי התקופה האמיתית (28 עד 31 ימים). יום שהתחיל נחשב
    const total = Math.round((b.paidUntil - b.periodStart) / DAY);
    if (total <= 0) return { days: 0, amount: 0 };
    const used = Math.min(total, Math.max(1, Math.ceil((now - b.periodStart) / DAY)));
    return { days: total - used, amount: Math.round(PRICE_ILS * (total - used) / total * 100) / 100 };
  }
  const left = Math.max(0, Math.floor(((t?.billing?.paidUntil || 0) - now) / DAY));
  return t?.billing?.canceled ? { days: 0, amount: 0 } : { days: left, amount: Math.round(PRICE_ILS * left / PAID_DAYS * 100) / 100 };
}
export const blockReason = (t, now) => {
  const s = billingState(t, now);
  if (!s || s.open) return "";
  return s.state === "past_due" ? "החיוב החודשי לא עבר" : s.state === "canceled" ? "המנוי בוטל" : s.state === "cap" ? "הגעתם למכסת התשובות" : s.state === "expired" ? "המנוי הסתיים" : "תקופת הניסיון הסתיימה";
};

/** תזכורת אחת ביום השלישי לניסיון, בשעות היום בישראל (ביום הרביעי הוא נסגר). */
export function reminderDue(t, now = Date.now()) {
  const b = t?.billing;
  if (!b || b.canceled || t.approved === false) return false;
  // מנוי בביט או ב-PayPal לא מתחדש לבד, ולכן גם לפני סוף כל חודש נשלחת תזכורת. הוראת קבע באשראי מתחדשת לבד.
  if (b.paidUntil ? b.via === "card" || b.pastDue || b.claimedAt || b.reminded === b.paidUntil : b.reminded) return false;
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Jerusalem" }).format(now));
  const end = b.paidUntil || b.since + TRIAL_DAYS * DAY;
  return now >= end - DAY && now < end && hour >= 9 && hour < 20;
}
const payLines = (payUrl) => [
  CARD_URL && payUrl === PAYMENT_URL && `לתשלום באשראי, בהוראת קבע חודשית: ${CARD_URL}`,
  payUrl && (/paypal/i.test(payUrl) ? `לתשלום ב-PayPal: ${payUrl}` : payUrl),
  (BIT_URL || BIT_PHONE) && payUrl === PAYMENT_URL && `לתשלום בביט: ${PRICE_ILS} ₪ ${BIT_URL ? "בקישור " + BIT_URL : "למספר " + BIT_PHONE}`,
  (payUrl === PAYMENT_URL && (payUrl || BIT_URL || BIT_PHONE || CARD_URL)) && 'בביט וב-PayPal כותבים בהערה את שם העסק. אחרי התשלום לוחצים "שילמתי" באזור האישי.',
].filter(Boolean).join("\n") || "לתשלום כתבו אלינו: segevmkg@gmail.com";
export const reminderText = (t, payUrl = PAYMENT_URL) => `היי ${t.contact?.name || ""}, כאן סמי. אתם לא תוכלו בלעדיי.\n${t.billing?.paidUntil ? `מחר מסתיים החודש ששולם ל-${t.name}` : `מחר מסתיימים ימי הניסיון של הבוט של ${t.name}`}.\nכדי שאמשיך לענות ללקוחות: ${PRICE_ILS} ₪ לחודש, בלי התחייבות. אפשר לבטל בכל רגע באזור האישי.\n${payLines(payUrl)}`;
