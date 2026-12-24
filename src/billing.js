// מנוי הבוט: 4 ימי ניסיון, ואז תשלום חודשי. חל רק על חיבורים עם billing (נרשמים במסלול "bot") —
// חיבורים קיימים לא מושפעים.
export const TRIAL_DAYS = 4;
export const TRIAL_REPLIES = 100;
export const MONTH_REPLIES = 1200;
export const PAID_DAYS = 30;
export const PRICE_ILS = 299; // לפני מע״מ. נבחר כך שגם לקוח כבד משאיר לפחות 200 ₪ (עם תקרת 1,200 תשובות)
export const VAT = 0.18;
export const PRICE_GROSS = Math.round(PRICE_ILS * (1 + VAT) * 100) / 100; // 352.82 ₪ כולל מע״מ
// תשלום בביט עד שהסליקה פעילה: המספר שאליו מעבירים. ריק = לא מוצג.
export const BIT_PHONE = /^05\d{8}$/.test((process.env.BIT_PHONE || "").replace(/\D/g, "")) ? process.env.BIT_PHONE.replace(/\D/g, "") : "";
// הקישור האישי מתוך קוד ה-QR של ביט. כשהוא קיים מציגים קוד וקישור, ולא את מספר הטלפון.
export const BIT_URL = /^https:\/\/www\.bitpay\.co\.il\/app\/me\/[\w-]+$/.test(process.env.BIT_URL || "") ? process.env.BIT_URL : "";
export const PAYMENT_URL = /^https:\/\//.test(process.env.PAYMENT_URL || "") ? process.env.PAYMENT_URL : "";
export const SINGLE_PLAN = process.env.SINGLE_PLAN !== "0"; // "0" מחזיר את ארבעת מסלולי הלידים לדף ההרשמה
export const BOT_PLAN = {
  id: "bot", name: "SMI · בוט לוואטסאפ", price: PRICE_ILS, leads: 0,
  features: [`${TRIAL_DAYS} ימי ניסיון`, `ואז ${PRICE_ILS} ₪ לחודש בתוספת מע״מ`, `עד ${MONTH_REPLIES.toLocaleString("he-IL")} תשובות בחודש`, "בלי התחייבות"]
};
const GRACE_DAYS = 3; // החיוב החודשי נקלט לפעמים מעט אחרי סוף התקופה
const DAY = 24 * 3600 * 1000;
export const newBilling = (now = Date.now()) => ({ since: now, used: 0, paidUntil: 0 });

export function billingState(t, now = Date.now()) {
  const b = t?.billing;
  if (!b) return null; // לא במנוי — בלי הגבלה
  if (b.canceled) return { state: "canceled", paid: false, until: b.canceled.at, used: b.used, limit: b.used, open: false, refund: b.canceled.refund, refunded: !!b.canceled.refunded };
  const paid = b.paidUntil > 0;
  const until = paid ? b.paidUntil : b.since + TRIAL_DAYS * DAY;
  const limit = paid ? MONTH_REPLIES : TRIAL_REPLIES;
  const auto = !!b.subscriptionId;
  if (paid && b.pastDue) return { state: "past_due", paid, until, used: b.used, limit, auto, open: false };
  const state = now >= until + (auto ? GRACE_DAYS * DAY : 0) ? (paid ? "expired" : "trial_over") : b.used >= limit ? "cap" : paid ? "active" : "trial";
  return { state, paid, until, used: b.used, limit, auto, open: state === "trial" || state === "active" };
}
/** החזר יחסי בביטול: מחיר כולל מע״מ × הימים המלאים שנותרו ÷ ימי התקופה. בניסיון או אחרי הסיום אין מה להחזיר. */
export function refundOf(t, now = Date.now()) {
  const b = t?.billing;
  if (b?.subscriptionId && b.periodStart && !b.canceled) { // הוראת קבע: לפי התקופה האמיתית (28 עד 31 ימים). יום שהתחיל נחשב
    const total = Math.round((b.paidUntil - b.periodStart) / DAY);
    const used = Math.min(total, Math.max(1, Math.ceil((now - b.periodStart) / DAY)));
    return { days: total - used, amount: Math.round(PRICE_GROSS * (total - used) / total * 100) / 100 };
  }
  const left = Math.max(0, Math.floor(((t?.billing?.paidUntil || 0) - now) / DAY));
  return t?.billing?.canceled ? { days: 0, amount: 0 } : { days: left, amount: Math.round(PRICE_GROSS * left / PAID_DAYS * 100) / 100 };
}
export const blockReason = (t, now) => {
  const s = billingState(t, now);
  if (!s || s.open) return "";
  return s.state === "past_due" ? "החיוב החודשי לא עבר" : s.state === "canceled" ? "המנוי בוטל" : s.state === "cap" ? "הגעתם למכסת התשובות" : s.state === "expired" ? "המנוי הסתיים" : "תקופת הניסיון הסתיימה";
};

/** תזכורת אחת ביום השלישי לניסיון, בשעות היום בישראל (ביום הרביעי הוא נסגר). */
export function reminderDue(t, now = Date.now()) {
  const b = t?.billing;
  if (!b || b.paidUntil || b.reminded || b.canceled || t.approved === false) return false;
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Jerusalem" }).format(now));
  return now >= b.since + (TRIAL_DAYS - 1) * DAY && now < b.since + TRIAL_DAYS * DAY && hour >= 9 && hour < 20;
}
const payLines = (payUrl) => [
  payUrl && (/paypal/i.test(payUrl) ? `לתשלום ב-PayPal: ${payUrl}` : payUrl),
  (BIT_URL || BIT_PHONE) && payUrl === PAYMENT_URL && `לתשלום בביט: ${PRICE_GROSS.toFixed(2)} ₪ ${BIT_URL ? "בקישור " + BIT_URL : "למספר " + BIT_PHONE}`,
  (payUrl === PAYMENT_URL && (payUrl || BIT_URL || BIT_PHONE)) && 'בהערה כותבים את שם העסק, ואחרי התשלום לוחצים "שילמתי" באזור הלקוח.',
].filter(Boolean).join("\n") || "לתשלום כתבו אלינו: segevmkg@gmail.com";
export const reminderText = (t, payUrl = PAYMENT_URL) => `היי ${t.contact?.name || ""}, כאן SEGEV MARKETING.\nמחר מסתיימים ימי הניסיון של הבוט של ${t.name}.\nכדי שימשיך לענות ללקוחות: ${PRICE_ILS} ₪ לחודש בתוספת מע״מ, בלי התחייבות.\n${payLines(payUrl)}`;
