// כרטיס אשראי דרך Allpay מהשרת: מנוי חודשי, בדיקה שהכסף נכנס, עצירה והחזר. מנוי חודשי נקרא אצלם לפי order_id שלנו.
// כבוי עד שמוגדרים ALLPAY_LOGIN ו-ALLPAY_KEY. המפתח נשמר רק במשתני הסביבה, והכרטיס מוקלד רק אצלם.
import crypto from "node:crypto";
import { GrowError as PayError } from "./grow.js";
const env = (k) => String(process.env[k] || "").trim();
const LOGIN = /^[\w.-]{3,80}$/.test(env("ALLPAY_LOGIN")) ? env("ALLPAY_LOGIN") : "", KEY = /^[\w-]{10,200}$/.test(env("ALLPAY_KEY")) ? env("ALLPAY_KEY") : "";
export const AP_ON = !!(LOGIN && KEY), AP_TEST = env("ALLPAY_ENV") === "test"; // test: רק חשבון הבדיקה משלם כאן
const LOCAL = /^http:\/\/127\.0\.0\.1:\d+$/.test(env("ALLPAY_API")) ? env("ALLPAY_API") : ""; // לבדיקות האוטומטיות בלבד
const BASE = LOCAL || "https://allpay.to", VAT = env("ALLPAY_VAT") === "0" ? 0 : 1; // 1 = המחיר כולל מע"מ, 0 = עוסק פטור
export const apFor = (t) => AP_ON && (!AP_TEST || !!t?.test);

/** החתימה של Allpay: שורות "שם=ערך" ממוינות. ריק לא נכנס, אפס כן. */
export function signOf(body, show = "") {
  const rows = [];
  const walk = (v, name) => {
    if (v === null || v === undefined || v === "") return;
    if (typeof v === "object") { for (const [k, x] of Object.entries(v)) walk(x, name ? `${name}.${k}` : k); return; }
    rows.push([name, v === true ? "1" : v === false ? "0" : String(v)]);
  };
  const { sign, ...rest } = body;
  walk(show ? { ...rest, show } : rest, "");
  rows.sort((a, b) => Buffer.compare(Buffer.from(a[0]), Buffer.from(b[0])));
  return crypto.createHmac("sha256", KEY).update(rows.map(r => r.join("=")).join("\n"), "utf8").digest("hex");
}
export function signed(m) {
  if (!AP_ON || !m || typeof m !== "object" || Array.isArray(m)) return false;
  const a = Buffer.from(String(m.sign || "")), b = Buffer.from(signOf(m));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
async function call(show, fields) {
  const body = { ...fields, login: LOGIN };
  body.sign = signOf(body, show);
  let r, j;
  try {
    r = await fetch(`${BASE}/app/?show=${show}&mode=api16`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), redirect: "error", signal: AbortSignal.timeout(20000) });
    j = await r.json();
  } catch (e) { throw new PayError(`${show}: אין תשובה מ-Allpay (${e.name})`); }
  if (j?.error_code) throw new PayError(`${show}: ${String(j.error_msg || "").slice(0, 120)} (${Number(j.error_code)})`, Number(j.error_code) || 1, true);
  if (!r.ok || !j || typeof j !== "object") throw new PayError(`${show}: תשובה לא ברורה מ-Allpay`, r.status);
  return j;
}
const payHost = (u) => { try { const x = new URL(u); return LOCAL ? x.hostname === "127.0.0.1" : x.protocol === "https:" && /(^|\.)(allpay\.to|allpay\.co\.il)$/.test(x.hostname); } catch { return false; } };

export const apState = { on: AP_ON, only: AP_TEST, ok: false, test: false, error: "" };
/** פותח מנוי אישי ומחזיר את דף התשלום. לא מוסרים ל-Allpay פרטים על הלקוח: הוא ממלא אותם שם. */
export async function openSub({ sum, back, ref, notify, test }) {
  const id = `smi-${ref}`;
  let d;
  try {
    d = await call("getpayment", {
      order_id: id, items: [{ name: test ? "SMI Bot, בדיקה" : "SMI Bot, מנוי חודשי", qty: 1, price: sum, vat: VAT }], currency_display: "ILS", currency_payment: "ILS", lang: "HE",
      webhook_url: notify, success_url: back, backlink_url: back, expire: Math.floor(Date.now() / 1000) + 86400,
      // החיוב הראשון מיד. בדיקה: חיוב אחד בלבד. מנוי: כל חודש, עד שמבטלים
      subscription: { start_type: 1, ...(test ? { end_type: 3, end_n: 1 } : { end_type: 1 }) }
    });
    if (apState.error) apState.error = "";
  } catch (e) { if (e.code === 22) apState.error = "צריך להפעיל ב-Allpay את מודול המנויים"; throw e; }
  if (!payHost(d.payment_url)) throw new PayError("getpayment: תשובה חסרה");
  // במצב ניסיון של Allpay אף כרטיס לא מחויב באמת, ולכן לקוח רגיל לא יכול לשלם בו
  if (Number(d.test_mode) === 1) { apState.test = true; if (!test) { await closePage({ processId: id }).catch(() => {}); throw new PayError("התשלום בכרטיס עוד לא פתוח", 0, true); } }
  return { processId: id, processToken: "", url: d.payment_url, prov: "ap" };
}
const status = async (o) => { try { return await call("subscriptionstatus", { order_id: o.processId }); } catch (e) { if (e.code === 6) return null; throw e; } }; // 6: עוד לא שילמו
/** כל החיובים שנכנסו במנוי הזה, לפי Allpay עצמם, מהישן לחדש. */
export async function chargesOfSub(o) {
  const d = await status(o);
  if (!d) return [];
  const ils = d.currency_display === "ILS" && (!d.currency_payment || d.currency_payment === "ILS");
  return (d.payments || []).filter(x => Number(x.ts) > 0 && Number(x.amount) > 0).sort((a, b) => a.ts - b.ts)
    .map(x => ({ id: `${o.processId}-${Number(x.ts)}`, token: o.processId, asmachta: "", sum: ils ? Number(x.amount) : 0, ...(/^https:\/\//.test(x.receipt || "") && { receipt: String(x.receipt) }) }));
}
/** מצב המנוי: ended = נגמר או בוטל, failing = החיוב האחרון לא עבר ו-Allpay ינסו שוב. */
export async function stateOfSub(o) {
  const s = Number((await status(o))?.status) || 0;
  return { status: s, on: s === 1 || s === 3, ended: s === 2 || s === 4, failing: s === 3 };
}
export async function stopSub(o) {
  const d = await call("cancelsubscription", { order_id: o.processId });
  if (![2, 4].includes(Number(d.status))) throw new PayError("cancelsubscription: המנוי עוד פעיל");
}
/** סוגר דף תשלום שעוד לא שילמו בו. */
export const closePage = (p) => call("cancelpayment", { order_id: p.processId });

const ilDate = (n) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(n);
async function refundsOf(order, from, now) {
  const d = await call("gettransactions", { date_from: ilDate(Math.max(from - 86400000, now - 29 * 86400000)), date_to: ilDate(now), type: "refund", order_id: order });
  return (d.transactions || []).filter(x => x.order_id === order).map(x => ({ id: String(x.transaction_id), sum: Math.abs(Number(x.amount)) }));
}
/** מחזיר כסף פעם אחת בלבד. ל-Allpay אין מפתח נגד כפילות, ולכן רושמים אילו החזרים היו לפני, ובכל ניסיון נוסף בודקים קודם אם ההחזר כבר נרשם אצלם. */
export async function refundSub(tx, sum, save, now = Date.now()) {
  const list = await refundsOf(tx.token, tx.first || now, now);
  if (tx.seen) { if (list.some(x => !tx.seen.includes(x.id) && Math.abs(x.sum - sum) < 0.01)) return; }
  else { tx.seen = list.map(x => x.id); tx.first = now; }
  save();
  const d = await call("refund", { order_id: tx.token, amount: sum });
  if (![3, 4].includes(Number(d.status))) throw new PayError("refund: תשובה לא ברורה");
}

export async function connect() {
  if (!AP_ON) return apState;
  try { const d = await call("checkkeys", {}); apState.test = Number(d.test_mode) === 1; apState.ok = true; apState.error = ""; }
  catch (e) { apState.ok = false; apState.error = [3, 5].includes(e.code) ? "המפתחות לא נכונים" : "Allpay לא ענו כמו שצריך"; console.error("[allpay]", e.message); }
  return apState;
}
