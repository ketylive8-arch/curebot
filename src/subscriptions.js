// מחזור החיים של מנוי בתשלום: דף תשלום, אימות, חידוש חודשי, חיוב שנכשל, ביטול והחזר.
// הבוט לא סומך על מה שהדפדפן אומר: כל תשלום נבדק ישירות מול SUMIT.
import crypto from "node:crypto";
import * as sumit from "./sumit.js";
import { billingState } from "./billing.js";
import { listTenants, getTenant, addOrder, detachSubscription, setSubscription, autoPaid, autoFailed, autoEnded, seenPayment, cancelBilling, markRefunded } from "./tenants.js";

const MIN = 60 * 1000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const LINK_MS = 50 * MIN; // הקישור של SUMIT חי שעה
const fail = (status, message) => Object.assign(new Error(message), { status });
const busy = new Set(); // פעולת כסף אחת בכל רגע לכל לקוח
async function locked(id, fn) {
  if (busy.has(id)) throw fail(409, "הפעולה הקודמת עוד בטיפול. נסו שוב בעוד רגע.");
  busy.add(id);
  try { return await fn(); } finally { busy.delete(id); }
}
let notify = () => {};
export const onNotify = (fn) => { notify = fn; };

/** מועד החיוב הבא: אותו יום בחודש הבא (31 בינואר ← 28 בפברואר). */
export function addMonth(ms) {
  const d = new Date(ms), day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth() + 1);
  if (d.getUTCDate() !== day) d.setUTCDate(0);
  return d.getTime();
}

/** רושם תשלום אחד של SUMIT אצל הלקוח. כסף שנכנס ולא הפעיל מנוי תמיד מגיע לקטי. */
function apply(t, p, first) {
  const b = t.billing, now = Date.now(), date = Math.min(Date.parse(p.Date) || now, now);
  const sub = (p.RecurringCustomerItemIDs || []).map(String)[0];
  if (b.payments?.includes(String(p.ID))) return;
  if (p.ValidPayment !== true) {
    if (!first && autoFailed(t.id, { payment: p.ID, sub })) notify(`החיוב החודשי של ${t.name} לא עבר (${p.StatusDescription || p.Status || "בלי פירוט"}). הבוט שלו הפסיק לענות עד לתשלום.`);
    return;
  }
  if (!(p.Amount > 0)) return; // החזר
  const start = first || Math.abs(date - b.paidUntil) > 10 * DAY ? date : b.paidUntil;
  let r = "wrong_sum";
  if (sumit.rightSum(p)) r = autoPaid(t.id, { payment: p.ID, first, sub, start, end: addMonth(start) });
  else seenPayment(t.id, p.ID);
  console.log(`[sumit] payment ${p.ID} ${t.id}: ${r}`);
  const why = { not_current: "ההוראה הזו כבר לא אמורה להיות פעילה", second: "ללקוח כבר יש מנוי פעיל", wrong_sum: "הסכום לא תואם למחיר" }[r];
  notify(why ? `תשלום ב-SUMIT שדורש בדיקה: ${t.name}, ${p.Amount} ₪. ${why}. מספר תשלום ${p.ID}.` : `תשלום נכנס ב-SUMIT: ${t.name}, ${p.Amount} ₪. המנוי פעיל.`);
}

/** אחרי התשלום הראשון: הוראת קבע לחודשים הבאים. קודם בודקים שאין כבר אחת, כדי שלקוח לא יחויב פעמיים. */
const warned = new Set();
async function ensureRecurring(id) {
  const t = getTenant(id);
  if (t?.billing?.subscriptionId !== "pending" || t.billing.canceled || busy.has(id)) return;
  await locked(id, async () => {
    try { setSubscription(id, (await sumit.liveRecurring(t))[0] || await sumit.createRecurring(t)); }
    catch (e) {
      console.error(`[sumit] recurring ${id}:`, e.message);
      if (!warned.has(id)) notify(`${t.name} שילם, אבל הוראת הקבע לחודש הבא עוד לא נפתחה. אנסה שוב לבד. אם זה לא יסתדר עד ${new Date(t.billing.paidUntil).toLocaleDateString("he-IL")}, לבדוק ב-SUMIT.`);
      warned.add(id);
    }
  });
}

export async function checkout(id, base) {
  return locked(id, async () => {
    const t = getTenant(id), b = t.billing;
    if (b.orders?.some(o => o.url)) await sync(); // אולי הקישור הקודם כבר שולם
    const s = billingState(t);
    if (b.subscriptionId && !b.canceled && (s.open || s.state === "cap")) throw fail(409, "כבר יש לכם מנוי פעיל");
    const open = b.orders?.find(o => o.url && Date.now() - o.at < LINK_MS);
    if (open) return open.url;
    if (b.subscriptionId && !b.canceled) { // חיוב שנכשל: סוגרים את ההוראה הישנה לפני שפותחים תשלום חדש
      for (const r of await sumit.liveRecurring(t)) await sumit.cancelRecurring(t, r);
      detachSubscription(id);
    }
    const order = `smi-${id}-${crypto.randomBytes(8).toString("hex")}`;
    const url = await sumit.paymentPage(t, order, base);
    addOrder(id, { id: order, at: Date.now(), url });
    return url;
  });
}

/** הלקוח חזר מדף התשלום עם מספר תשלום. בודקים אותו מול SUMIT, ורק תשלום על הזמנה שלו נחשב. */
const lastConfirm = new Map(), orphan = new Set();
export async function confirm(id, paymentId) {
  const t = getTenant(id), now = Date.now();
  if (!t?.billing?.orders?.length || !/^\d{1,18}$/.test(paymentId) || now - (lastConfirm.get(id) || 0) < 2500) return;
  lastConfirm.set(id, now);
  const p = await sumit.getPayment(paymentId);
  if (p && t.billing.orders.some(o => o.id === p.ExternalIdentifier)) apply(t, p, true);
  else if (p?.ValidPayment && !p.ExternalIdentifier && sumit.rightSum(p) && !orphan.has(paymentId)) {
    orphan.add(paymentId);
    notify(`${t.name} חזר מדף התשלום עם תשלום ${paymentId}, אבל SUMIT לא מסרה למי הוא שייך. לבדוק ב-SUMIT ולהפעיל ידנית.`);
  }
  await ensureRecurring(id);
}

export async function cancel(id) {
  return locked(id, async () => {
    const t = getTenant(id), b = t?.billing;
    if (!b || b.canceled) throw fail(400, "אין מנוי פעיל לביטול");
    if (b.orders?.some(o => o.url)) await sync(); // תשלום שנכנס ממש עכשיו חייב להיכלל בהחזר
    if (b.subscriptionId) for (const r of await sumit.liveRecurring(t)) await sumit.cancelRecurring(t, r);
    const r = cancelBilling(id);
    let refunded = !r.amount, note = "אין מה להחזיר.";
    if (r.amount && !b.canceled.sub) note = `לבטל את החיוב ולהחזיר ידנית ${r.amount.toFixed(2)} ₪ (${r.days} ימים).`; // שולם מחוץ ל-SUMIT
    else if (r.amount) {
      try { await sumit.refund(t, r.amount); markRefunded(id); refunded = true; note = `הוחזרו לכרטיס ${r.amount.toFixed(2)} ₪.`; }
      catch (e) {
        console.error(`[sumit] refund ${id}:`, e.message);
        note = `ההחזר של ${r.amount.toFixed(2)} ₪ ${e.answered ? "נדחה. להחזיר ידנית ב-SUMIT." : "לא אושר. לבדוק ב-SUMIT אם הוא בוצע, ורק אם לא, להחזיר ידנית."}`;
      }
    }
    notify(`ביטול מנוי: ${t.name} (${t.ownerNumber}). ${note}`);
    return { ...r, refunded };
  });
}

/** סורק את התשלומים האחרונים: חידושים, חיובים שנכשלו, ולקוחות ששילמו וסגרו את הדף. */
let running = null, lastSync = 0;
export const sync = () => running ||= doSync().finally(() => { running = null; });
async function doSync() {
  const now = Date.now(), all = listTenants().filter(t => t.billing);
  const payments = await sumit.listPayments(new Date(now - 10 * DAY), new Date(now + DAY));
  for (const p of payments.sort((a, b) => (Date.parse(a.Date) || 0) - (Date.parse(b.Date) || 0) || a.ID - b.ID)) {
    const subs = (p.RecurringCustomerItemIDs || []).map(String);
    const renew = all.find(t => t.billing.subs?.some(s => subs.includes(s)));
    const first = !renew && p.ExternalIdentifier && all.find(t => t.billing.orders?.some(o => o.id === p.ExternalIdentifier));
    if (renew || first) apply(renew || first, p, !renew);
  }
  lastSync = now;
  for (const t of all) {
    await ensureRecurring(t.id);
    const b = t.billing;
    if (!b.subscriptionId || b.subscriptionId === "pending" || b.canceled || b.pastDue || now < b.paidUntil + DAY || busy.has(t.id)) continue;
    if (!(await sumit.liveRecurring(t)).includes(b.subscriptionId) && autoEnded(t.id)) notify(`הוראת הקבע של ${t.name} נסגרה ב-SUMIT. הבוט שלו הפסיק לענות.`);
  }
}
/** SUMIT גובה על קריאות מעבר למכסה, לכן פונים אליה רק כשיש מה לבדוק. */
export function syncDue(now = Date.now()) {
  return listTenants().some(({ billing: b }) => {
    if (!b) return false;
    const order = b.orders?.findLast(o => o.url);
    if (order && now - order.at < 75 * MIN && now - lastSync > 15 * MIN && now - order.at > 5 * MIN) return true;
    if (order && now - order.at < 9 * DAY && now - order.at > 75 * MIN && lastSync < order.at + 75 * MIN) return true;
    if (b.subscriptionId && !b.canceled && (b.subscriptionId === "pending" || now > b.paidUntil - DAY) && now - lastSync > 6 * HOUR) return true;
    return false;
  });
}
