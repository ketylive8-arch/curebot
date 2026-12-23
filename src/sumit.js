// SUMIT: הקריאות ל-API של חברת הסליקה (https://app.sumit.co.il/developers/api/). בלי תלויות.
// פעיל רק כשמוגדרים בשרת SUMIT_COMPANY_ID ו-SUMIT_API_KEY. מזינים אותם ב-Render בלבד.
import { PRICE_GROSS } from "./billing.js";

export const sumitOn = (env = process.env) => !!(env.SUMIT_COMPANY_ID && env.SUMIT_API_KEY);
export const ITEM = "SMI · בוט לוואטסאפ";
const LIVE = { 0: 1, 11: 1, 12: 1, 14: 1, Active: 1, GracePeriod: 1, PendingForFirstPayment: 1, PendingRetry: 1 };

/** e.answered=true: SUMIT ענתה שהפעולה נדחתה. בלי זה לא ידוע אם הפעולה בוצעה, ואסור לחזור עליה לבד. */
async function call(path, body) {
  const r = await fetch((process.env.SUMIT_API || "https://api.sumit.co.il") + path, {
    method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ Credentials: { CompanyID: Number(process.env.SUMIT_COMPANY_ID), APIKey: process.env.SUMIT_API_KEY }, ...body })
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new Error("SUMIT: HTTP " + r.status);
  if (j.Status !== 0 && j.Status !== "Success") throw Object.assign(new Error("SUMIT: " + (j.UserErrorMessage || j.Status)), { answered: j.Status === 1 || j.Status === "BusinessError" });
  return j.Data || {};
}

const customer = (t) => ({ SearchMode: 2, ExternalIdentifier: "smi-" + t.id, Name: t.name, Phone: t.ownerNumber, ...(t.contact?.email && { EmailAddress: t.contact.email }) });
const line = (price) => ({ Item: { Name: ITEM }, Quantity: 1, UnitPrice: price, Currency: 0 });

/** דף תשלום מאובטח של SUMIT. הכרטיס נשמר אצלם, והוא משמש אחר כך להוראת הקבע ולהחזר. */
export async function paymentPage(t, order, base) {
  const d = await call("/billing/payments/beginredirect/", {
    Customer: customer(t), Items: [line(PRICE_GROSS)], VATIncluded: true, MaximumPayments: 1, ExternalIdentifier: order,
    RedirectURL: `${base}/?paid=1`, CancelRedirectURL: `${base}/`, ExpirationHours: 1, UpdateCustomerOnSuccess: true, PreventSavingPaymentMethod: false
  });
  if (!/^https:\/\//.test(d.RedirectURL || "")) throw new Error("SUMIT: לא התקבל קישור לתשלום");
  return d.RedirectURL;
}
export const getPayment = async (id) => (await call("/billing/payments/get/", { PaymentID: Number(id) })).Payment;
export async function listPayments(from, to) {
  const all = [];
  for (let i = 0; i < 20; i++) {
    const d = await call("/billing/payments/list/", { Date_From: from.toISOString(), Date_To: to.toISOString(), StartIndex: i * 1000 });
    all.push(...(d.Payments || []));
    if (!d.HasNextPage) return all;
  }
  throw new Error("SUMIT: יותר מדי תשלומים לסריקה");
}
export const rightSum = (p) => (p.Currency === 0 || p.Currency === "ILS") && Math.abs(p.Amount - PRICE_GROSS) < 0.005;

/** הוראות הקבע החיות של הלקוח על הבוט (לא על מוצרים אחרים של העסק). */
export async function liveRecurring(t) {
  const d = await call("/billing/recurring/listforcustomer/", { Customer: customer(t), IncludeInactive: false });
  const mine = t.billing.subs || [];
  return (d.RecurringItems || []).filter(x => LIVE[x.Status] && (x.Item?.Name === ITEM || mine.includes(String(x.ID)))).map(x => String(x.ID));
}
/** הוראת קבע חודשית בלי תאריך סיום, על הכרטיס שנשמר, מהיום שבו נגמר החודש ששולם. */
export async function createRecurring(t) {
  const start = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(t.billing.paidUntil);
  const d = await call("/billing/recurring/charge/", {
    Customer: customer(t), VATIncluded: true, OnlyDocument: false, UpdateCustomerByEmail: false,
    Items: [{ ...line(PRICE_GROSS), Item: { Name: ITEM, Duration_Months: 1, Duration_Days: 0 }, Duration_Months: 1, Duration_Days: 0, Recurrence: 0, Date_Start: start }]
  });
  const id = d.RecurringCustomerItemIDs?.[0];
  if (!id) throw new Error("SUMIT: לא נוצרה הוראת קבע");
  return String(id);
}
export const cancelRecurring = (t, id) => call("/billing/recurring/cancel/", { Customer: customer(t), RecurringCustomerItemID: Number(id) });
/** החזר לכרטיס השמור: חיוב בסכום שלילי, עם מסמך זיכוי. */
export async function refund(t, amount) {
  const p = (await call("/billing/payments/charge/", { Customer: customer(t), Items: [line(-amount)], VATIncluded: true, SupportCredit: true, UpdateCustomerByEmail: true })).Payment;
  if (p?.ValidPayment !== true) throw Object.assign(new Error("SUMIT: ההחזר נדחה: " + (p?.StatusDescription || p?.Status || "")), { answered: !!p });
}
