// כרטיס אשראי דרך SUMIT מהשרת: דף תשלום מאובטח, חיוב חודשי, בדיקה שהכסף נכנס, עצירה והחזר.
// כבוי עד שמוגדרים SUMIT_COMPANY_ID ו-SUMIT_API_KEY. עד ש-SUMIT_ENV=live רק חשבון הבדיקה משלם כאן. הכרטיס מוקלד ונשמר רק אצלם.
// לכל דף תשלום נפתח אצלם כרטיס לקוח נפרד: כך יודעים בוודאות איזה תשלום שייך לאיזה מנוי, וההחזר חוזר לכרטיס ששילם.
import { GrowError as PayError } from "./grow.js";
const env = (k) => String(process.env[k] || "").trim();
const CO = /^\d{3,15}$/.test(env("SUMIT_COMPANY_ID")) ? Number(env("SUMIT_COMPANY_ID")) : 0, KEY = /^[\w-]{10,200}$/.test(env("SUMIT_API_KEY")) ? env("SUMIT_API_KEY") : "";
export const SM_ON = !!(CO && KEY), SM_LIVE = env("SUMIT_ENV") === "live";
const LOCAL = /^http:\/\/127\.0\.0\.1:\d+$/.test(env("SUMIT_API")) ? env("SUMIT_API") : ""; // לבדיקות האוטומטיות בלבד
export const smFor = (t) => SM_ON && (SM_LIVE || !!t?.test);
const DAY = 86400000, ITEM = "SMI Bot, מנוי חודשי";

async function call(path, body) {
  let r, j;
  try {
    r = await fetch((LOCAL || "https://api.sumit.co.il") + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ Credentials: { CompanyID: CO, APIKey: KEY }, ...body }), redirect: "error", signal: AbortSignal.timeout(30000) });
    j = await r.json();
  } catch (e) { throw new PayError(`${path}: אין תשובה מ-SUMIT (${e.name})`); }
  if (j?.Status === 1 || j?.Status === "BusinessError") throw new PayError(`${path}: ${String(j.UserErrorMessage || "סירבו").slice(0, 160)}`, 1, true); // סירוב ברור
  if (!r.ok || !j || (j.Status !== 0 && j.Status !== "Success")) throw new PayError(`${path}: תשובה לא ברורה מ-SUMIT`, r.status);
  return j.Data || {};
}
const site = (u) => { try { const x = new URL(u); return LOCAL ? x.hostname === "127.0.0.1" : x.protocol === "https:" && /(^|\.)sumit\.co\.il$/.test(x.hostname); } catch { return false; } };
const cust = (o) => ({ ID: Number(o.processToken || o.token) });

export const smState = { on: SM_ON, live: SM_LIVE, ok: false, test: false, error: "" };
/** פותח דף תשלום אישי. השם, הטלפון והמייל נמסרים כדי שהחשבונית תצא על שם הלקוח ותישלח אליו. */
export async function openSub({ sum, back, ref, test, who = {} }) {
  if (!test && smState.test) throw new PayError("התשלום בכרטיס עוד לא פתוח", 0, true); // חשבון בדיקות של SUMIT לא מחייב באמת
  const id = `smi-${ref}`;
  const c = await call("/accounting/customers/create/", { Details: { Name: test ? "בדיקה SMI" : who.biz || who.fullName || "לקוח SMI", ExternalIdentifier: id, SearchMode: 1, ...(who.phone && { Phone: who.phone }), ...(who.email && { EmailAddress: who.email }) } });
  if (!(Number(c.CustomerID) > 0)) throw new PayError("customers/create: תשובה חסרה");
  const d = await call("/billing/payments/beginredirect/", {
    Customer: { ID: Number(c.CustomerID) }, Items: [{ Item: { Name: test ? "SMI Bot, בדיקה" : ITEM, SearchMode: 0 }, Quantity: 1, UnitPrice: sum, Currency: 0 }], VATIncluded: true, MaximumPayments: 0,
    ExternalIdentifier: id, RedirectURL: back, CancelRedirectURL: back, ExpirationHours: 1, UpdateCustomerOnSuccess: true, PreventSavingPaymentMethod: false
  });
  if (!site(d.RedirectURL)) throw new PayError("beginredirect: תשובה חסרה");
  return { processId: id, processToken: String(c.CustomerID), url: d.RedirectURL, prov: "sm" };
}

// כל פנייה ל-SUMIT נספרת במסלול. לכן רשימת התשלומים נשלפת פעם אחת לכל הלקוחות יחד.
let last = { at: 0, list: null };
function payments(fresh) {
  const now = Date.now();
  if (!fresh && last.list && now - last.at < 15000) return last.list;
  const list = (async () => {
    const all = [];
    for (let i = 0; i < 20; i++) {
      const d = await call("/billing/payments/list/", { Date_From: new Date(now - 40 * DAY).toISOString(), Date_To: new Date(now + DAY).toISOString(), Valid: true, StartIndex: i * 1000 });
      all.push(...(d.Payments || []));
      if (!d.HasNextPage) return all;
    }
    throw new PayError("payments/list: יותר מדי תשלומים");
  })();
  last = { at: now, list }; list.catch(() => { if (last.list === list) last = { at: 0, list: null }; });
  return list;
}
const mine = async (o, fresh) => (await payments(fresh)).filter(p => String(p.CustomerID) === String(o.processToken || o.token) && p.ValidPayment === true);
/** החיובים שנכנסו במנוי הזה, לפי SUMIT עצמם: התשלום הראשון, ואחריו רק חיובים של החיוב החודשי. החזר אף פעם לא נחשב חיוב. */
export async function chargesOfSub(o) {
  const list = (await mine(o)).filter(p => Number(p.Amount) > 0).sort((a, b) => a.ID - b.ID), first = o.id || String(list.find(p => !p.RecurringCustomerItemIDs?.length)?.ID || "");
  return list.filter(p => String(p.ID) === first || p.RecurringCustomerItemIDs?.length)
    .map(p => ({ id: String(p.ID), token: String(p.CustomerID), asmachta: "", sum: p.Currency === 0 || p.Currency === "ILS" ? Number(p.Amount) : 0, ...(Number(p.DocumentID) > 0 && { doc: Number(p.DocumentID) }) }));
}
/** קישור לחשבונית של חיוב. */
export async function receiptOf(tx) {
  const u = (await call("/accounting/documents/getdetails/", { DocumentID: tx.doc })).DocumentDownloadURL;
  return site(u) && u.length < 290 ? u : "";
}

// מצב החיוב החודשי אצלם: 0 פעיל, 12 מחכה לחיוב הראשון, 11 ו-14 החיוב לא עבר וינסו שוב, 3 החיוב לא עבר והופסק, השאר נגמר או בוטל
const CODE = { Active: 0, Cancelled: 1, DisabledFailedBillingPayment: 3, FinishedExpired: 9, GracePeriod: 11, PendingForFirstPayment: 12, CancelledByCustomer: 13, PendingRetry: 14 };
const items = async (o, all) => ((await call("/billing/recurring/listforcustomer/", { Customer: cust(o), IncludeInactive: all })).RecurringItems || []).map(x => ({ id: Number(x.ID), s: Number(CODE[x.Status] ?? x.Status) }));
const live = (x) => [0, 11, 12, 14].includes(x.s);
export async function stateOfSub(o) {
  if (!o.sub) return { on: false, ended: false, failing: false }; // עוד לא נפתח חיוב חודשי, אין מה לשאול
  const x = (await items(o, true)).find(y => y.id === o.sub);
  if (!x) throw new PayError("listforcustomer: החיוב החודשי לא נמצא");
  return { on: live(x), ended: [1, 9, 13].includes(x.s), failing: [3, 11, 14].includes(x.s) };
}
/** פותח את החיוב החודשי, מתאריך החיוב הבא. קודם בודקים שלא נפתח כבר, כדי שלא יחויבו פעמיים. */
export async function startRenewal(o, sum, from, now = Date.now()) {
  const was = (await items(o, false)).find(live);
  if (was) return was.id;
  const start = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(Math.max(from, now));
  const d = await call("/billing/recurring/charge/", { Customer: cust(o), VATIncluded: true, OnlyDocument: false, Items: [{ Item: { Name: ITEM, Duration_Months: 1, Duration_Days: 0 }, Quantity: 1, UnitPrice: sum, Currency: 0, Date_Start: start, Duration_Months: 1, Duration_Days: 0, Recurrence: 0 }] });
  const id = Number(d.RecurringCustomerItemIDs?.[0]);
  if (!(id > 0)) throw new PayError("recurring/charge: תשובה חסרה");
  return id;
}
export async function stopSub(o) {
  for (const x of (await items(o, false)).filter(live)) await call("/billing/recurring/cancel/", { Customer: cust(o), RecurringCustomerItemID: x.id });
}
/** מחזיר כסף פעם אחת בלבד. אין אצלם מפתח נגד כפילות, ולכן רושמים אילו תשלומים היו לפני, ובכל ניסיון נוסף בודקים קודם אם ההחזר כבר נרשם. */
export async function refundSub(tx, sum, save) {
  const list = (await mine(tx, true)).filter(p => !p.RecurringCustomerItemIDs?.length);
  if (tx.seen) { if (list.some(p => !tx.seen.includes(String(p.ID)) && Math.abs(Math.abs(Number(p.Amount)) - sum) < 0.01)) return; }
  else tx.seen = list.map(p => String(p.ID));
  save();
  const p = (await call("/billing/payments/charge/", { Customer: cust(tx), Items: [{ Item: { Name: "SMI Bot, החזר", SearchMode: 0 }, Quantity: 1, UnitPrice: -sum, Currency: 0 }], VATIncluded: true, SupportCredit: true, UpdateCustomerByEmail: true })).Payment;
  if (p?.ValidPayment === false) throw new PayError(`refund: ${String(p.StatusDescription || p.Status || "סירבו").slice(0, 120)}`, 1, true);
  if (p?.ValidPayment !== true) throw new PayError("refund: תשובה לא ברורה");
}

export async function connect() {
  if (!SM_ON) return smState;
  try { const c = (await call("/website/companies/getdetails/", {})).Company || {}; smState.test = String(c.CorporateNumber || "") === "999999998"; smState.ok = true; smState.error = ""; }
  catch (e) { smState.ok = false; smState.error = e.sure ? "SUMIT לא קיבלו את המפתחות" : "SUMIT לא ענו כמו שצריך"; console.error("[sumit]", e.message); }
  return smState;
}
