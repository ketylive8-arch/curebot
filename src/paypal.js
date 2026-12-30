// PayPal מהשרת: פתיחת מנוי חודשי, בדיקה שהכסף נכנס, ביטול המנוי והחזר.
// כבוי עד שמוגדרים PAYPAL_CLIENT_ID ו-PAYPAL_SECRET. הם נשמרים רק במשתני הסביבה, ואף פעם לא נרשמים ביומן.
import crypto from "node:crypto"; import fs from "node:fs"; import path from "node:path";
import { DATA_DIR } from "./tenants.js";
import { PRICE_ILS, TEST_PRICE } from "./billing.js";
import { GrowError as PayError } from "./grow.js";

const env = (k) => String(process.env[k] || "").trim();
const word = (k) => /^[\w-]{10,200}$/.test(env(k)) ? env(k) : "";
export const PP_SANDBOX = env("PAYPAL_ENV") === "sandbox"; // סביבת הניסיון של PayPal: רק חשבון הבדיקה משתמש בה
const LOCAL = /^http:\/\/127\.0\.0\.1:\d+$/.test(env("PAYPAL_API")) ? env("PAYPAL_API") : ""; // לבדיקות האוטומטיות בלבד
const BASE = LOCAL || (PP_SANDBOX ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com");
const ID = word("PAYPAL_CLIENT_ID"), SECRET = word("PAYPAL_SECRET");
export const PP_ON = !!(ID && SECRET);
/** אצל מי התשלום נפתח ב-PayPal. */
export const ppFor = (t) => PP_ON && (!PP_SANDBOX || !!t?.test);

let token = "", tokenEnd = 0;
async function http(method, url, { headers = {}, body } = {}) {
  try {
    const r = await fetch(BASE + url, { method, body, redirect: "error", headers: { Accept: "application/json", ...headers }, signal: AbortSignal.timeout(15000) });
    const text = await r.text();
    let j = {}; try { j = text ? JSON.parse(text) : {}; } catch { if (r.ok) throw new Error("תשובה לא ברורה"); }
    return { status: r.status, ok: r.ok, j };
  } catch (e) { throw new PayError(`${method} ${url.split("?")[0]}: אין תשובה מ-PayPal (${e.name})`); }
}
async function login() {
  if (token && Date.now() < tokenEnd) return token;
  const r = await http("POST", "/v1/oauth2/token", { body: "grant_type=client_credentials", headers: { Authorization: "Basic " + Buffer.from(`${ID}:${SECRET}`).toString("base64"), "Content-Type": "application/x-www-form-urlencoded" } });
  if (!r.ok || !r.j.access_token) throw new PayError(`כניסה ל-PayPal נכשלה (${r.status})`, r.status || 1, r.status < 500);
  token = r.j.access_token; tokenEnd = Date.now() + Math.max(60, (Number(r.j.expires_in) || 600) - 120) * 1000;
  return token;
}
/** key: אותה בקשה פעמיים עם אותו מפתח מתבצעת אצל PayPal פעם אחת בלבד. */
async function call(method, url, body, key) {
  for (let again = false; ; again = true) {
    const r = await http(method, url, { body: body && JSON.stringify(body), headers: { Authorization: "Bearer " + await login(), ...(body && { "Content-Type": "application/json" }), ...(key && { "PayPal-Request-Id": key }), ...(method === "POST" && { Prefer: "return=representation" }) } });
    if (r.ok) return r.j;
    if (r.status === 401 && !again) { token = ""; continue; }
    const why = [r.j.name, r.j.details?.[0]?.issue].filter(Boolean).map(x => String(x).slice(0, 60)).join(" ");
    const e = new PayError(`${method} ${url.split("?")[0]}: ${r.status} ${why}`, r.status, r.status < 500 && r.status !== 409); // 409: אותה בקשה עוד רצה
    e.issue = String(r.j.details?.[0]?.issue || ""); throw e;
  }
}
const ils = (n) => ({ value: n.toFixed(2), currency_code: "ILS" });
const money = (m) => m?.currency_code === "ILS" ? Number(m.value) || 0 : 0;

// המוצר והתוכנית נוצרים ב-PayPal פעם אחת, ומספריהם נשמרים כאן. מפתחות אחרים = חשבון אחר = תוכנית חדשה.
const FILE = path.join(DATA_DIR, "paypal.json"), WHO = crypto.createHash("sha256").update(BASE + ID).digest("hex").slice(0, 16);
let box; try { box = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { box = {}; }
const keep = () => { fs.writeFileSync(FILE + ".tmp", JSON.stringify(box), { mode: 0o600 }); fs.renameSync(FILE + ".tmp", FILE); };
const making = new Map();
function planFor(sum) {
  const k = `${WHO}:${sum}`;
  if (box[k]) return Promise.resolve(box[k]);
  if (!making.has(k)) making.set(k, makePlan(k, sum).finally(() => making.delete(k)));
  return making.get(k);
}
async function makePlan(k, sum) {
  const p = `${WHO}:product`, once = sum === TEST_PRICE;
  if (!box[p]) { box[p] = (await call("POST", "/v1/catalogs/products", { name: "SMI Bot", description: "WhatsApp assistant for businesses", type: "SERVICE", category: "SOFTWARE" }, `sami-product-${WHO}`)).id; keep(); }
  const d = await call("POST", "/v1/billing/plans", {
    product_id: box[p], name: once ? "SMI Bot, בדיקה" : "SMI Bot, מנוי חודשי", status: "ACTIVE",
    // בדיקה: חיוב אחד בלבד. מנוי: כל חודש, עד שמבטלים
    billing_cycles: [{ frequency: { interval_unit: "MONTH", interval_count: 1 }, tenure_type: "REGULAR", sequence: 1, total_cycles: once ? 1 : 0, pricing_scheme: { fixed_price: ils(sum) } }],
    // חיוב שנכשל לא מצטבר לחודש הבא. PayPal מנסים שוב אחרי 5 ו-10 ימים
    payment_preferences: { auto_bill_outstanding: false, payment_failure_threshold: 1 }
  }, `sami-plan-${WHO}-${sum}`);
  if (!/^P-\w+$/.test(d.id || "")) throw new PayError("plans: תשובה חסרה");
  box[k] = d.id; keep();
  return d.id;
}
const payHost = (u) => { try { const x = new URL(u); return LOCAL ? x.hostname === "127.0.0.1" : x.protocol === "https:" && x.hostname === (PP_SANDBOX ? "www.sandbox.paypal.com" : "www.paypal.com"); } catch { return false; } };

/** פותח מנוי אישי ומחזיר את הדף שבו הלקוח מאשר אותו. לא מוסרים ל-PayPal פרטים על הלקוח. */
export async function openSub({ sum, back, ref }) {
  const d = await call("POST", "/v1/billing/subscriptions", {
    plan_id: await planFor(sum), custom_id: ref,
    application_context: { brand_name: "SMI Bot", locale: "he-IL", shipping_preference: "NO_SHIPPING", user_action: "SUBSCRIBE_NOW", payment_method: { payer_selected: "PAYPAL", payee_preferred: "IMMEDIATE_PAYMENT_REQUIRED" }, return_url: back, cancel_url: back }
  }, `sami-sub-${ref}`);
  const url = (d.links || []).find(l => l.rel === "approve")?.href;
  if (!/^I-\w+$/.test(d.id || "") || !payHost(url)) throw new PayError("subscriptions: תשובה חסרה");
  return { processId: d.id, processToken: "", url, prov: "pp" };
}
/** כל החיובים שנכנסו במנוי הזה, לפי PayPal עצמם, מהישן לחדש. pending = שולם, אבל PayPal מחזיקים את הכסף. */
export async function chargesOfSub(o) {
  const now = Date.now(), from = Math.max(now - 90 * 86400000, Math.min(o.at, now) - 86400000), iso = (n) => new Date(n).toISOString();
  const d = await call("GET", `/v1/billing/subscriptions/${o.processId}/transactions?start_time=${iso(from)}&end_time=${iso(now + 60000)}`);
  return (d.transactions || []).filter(x => x.id && ["COMPLETED", "PARTIALLY_REFUNDED", "PENDING"].includes(x.status))
    .sort((a, b) => String(a.time).localeCompare(String(b.time)))
    .map(x => ({ id: String(x.id), token: String(x.id), asmachta: "", sum: money(x.amount_with_breakdown?.gross_amount), ...(x.status === "PENDING" && { pending: true }) }));
}
/** מצב המנוי: ended = נגמר ב-PayPal (גם אם הלקוח ביטל שם), failing = החיוב האחרון לא עבר. */
export async function stateOfSub(o) {
  const d = await call("GET", `/v1/billing/subscriptions/${o.processId}`), b = d.billing_info || {}, at = (x) => Date.parse(x?.time) || 0;
  return { status: d.status, on: ["ACTIVE", "APPROVED", "SUSPENDED"].includes(d.status), ended: ["CANCELLED", "EXPIRED"].includes(d.status), failing: d.status === "SUSPENDED" || b.failed_payments_count > 0 || at(b.last_failed_payment) > at(b.last_payment) };
}
export async function stopSub(o) {
  try { await call("POST", `/v1/billing/subscriptions/${o.processId}/cancel`, { reason: "Canceled" }); }
  catch (e) { // כבר בוטל או הסתיים: אין מה לעצור
    if (e.code === 422 || e.code === 404) { const s = await stateOfSub(o); if (s.ended) return; }
    throw e;
  }
}
/** מחזיר כסף. key קבוע לכל החזר, ולכן מותר לשלוח שוב כשלא ברור אם עבר. */
export async function refundSub(tx, sum, key) {
  const id = encodeURIComponent(tx.id);
  let d;
  try { d = await call("POST", `/v2/payments/captures/${id}/refund`, { amount: ils(sum) }, key); }
  catch (e) {
    if (e.code !== 404) throw e;
    d = await call("POST", `/v1/payments/sale/${id}/refund`, { amount: { total: sum.toFixed(2), currency: "ILS" } }, key); // הדרך הוותיקה לחיובי מנוי
  }
  const s = String(d.status || d.state || "").toUpperCase();
  if (["FAILED", "CANCELLED"].includes(s)) throw new PayError(`refund: ${s}`, 422, true);
}

// ── חיבור ראשון ובדיקת מצב ──
const EVENTS = ["BILLING.SUBSCRIPTION.ACTIVATED", "BILLING.SUBSCRIPTION.CANCELLED", "BILLING.SUBSCRIPTION.SUSPENDED", "BILLING.SUBSCRIPTION.EXPIRED", "BILLING.SUBSCRIPTION.PAYMENT.FAILED", "PAYMENT.SALE.COMPLETED"];
export const ppState = { on: PP_ON, sandbox: PP_SANDBOX, ok: false, notices: false, error: "" };
/** בודק את המפתחות, מכין את התוכנית ב-PayPal ומבקש מהם להודיע על כל שינוי לכתובת הסודית שלנו. */
export async function connect(hook) {
  if (!PP_ON) return ppState;
  try {
    await login();
    await planFor(PP_SANDBOX ? TEST_PRICE : PRICE_ILS); await planFor(TEST_PRICE);
    ppState.ok = true; ppState.error = "";
  } catch (e) { ppState.ok = false; ppState.error = e.code === 401 || e.code === 400 ? "המפתחות לא נכונים" : "PayPal לא ענו כמו שצריך"; console.error("[paypal]", e.message); return ppState; }
  if (!ppState.notices && (LOCAL || hook.startsWith("https://"))) try {
    const d = await call("GET", "/v1/notifications/webhooks");
    if (!(d.webhooks || []).some(w => w.url === hook)) await call("POST", "/v1/notifications/webhooks", { url: hook, event_types: EVENTS.map(name => ({ name })) });
    ppState.notices = true;
  } catch (e) { console.error("[paypal]", e.message); } // בלי הודעות הכל עדיין מתעדכן, בסבב הקבוע
  return ppState;
}
