// סליקה ב-Grow מהשרת: פתיחת תשלום, בדיקה שהכסף נכנס, עצירת הוראת קבע והחזר.
// כבוי עד שמוגדרים GROW_USER_ID ו-GROW_PAGE_CODE. המזהים נשמרים רק במשתני הסביבה.
const env = (k) => String(process.env[k] || "").trim();
const word = (k) => /^[\w-]{4,80}$/.test(env(k)) ? env(k) : "";
export const SANDBOX = env("GROW_ENV") === "sandbox"; // סביבת הניסיון של Grow: רק חשבון הבדיקה משתמש בה
const LOCAL = /^http:\/\/127\.0\.0\.1:\d+$/.test(env("GROW_API")) ? env("GROW_API") : ""; // לבדיקות האוטומטיות בלבד
const BASE = LOCAL || (SANDBOX ? "https://sandbox.meshulam.co.il" : "https://secure.meshulam.co.il");
const USER = word("GROW_USER_ID"), PAGE = word("GROW_PAGE_CODE"), ONCE = word("GROW_PAGE_CODE_ONCE"), KEY = word("GROW_API_KEY");
export const GROW_ON = !!(USER && PAGE);
const WEBHOOK_KEYS = env("GROW_WEBHOOK_KEY").split(",").map(x => x.trim()).filter(Boolean);

/** אילו תשלומים נפתחים דרך Grow אצל הלקוח הזה, ובאיזה דף: "month" הוראת קבע, "once" חד-פעמי. */
export function growPages(t) {
  if (!GROW_ON) return {};
  if (t?.test) return SANDBOX ? { card: "month" } : ONCE ? { card: "once" } : {};
  return SANDBOX ? {} : { card: "month", ...(ONCE && { bit: "once" }) };
}
/** שגיאה מ-Grow. sure = ברור שהפעולה לא בוצעה. אחרת לא יודעים, ואסור לנסות שוב לבד. */
export class GrowError extends Error {
  constructor(message, code = 0, sure = false) { super(message); this.code = code; this.sure = sure; }
}
async function call(method, page, fields) {
  const f = new FormData();
  if (page) f.set("pageCode", page === "once" ? ONCE : PAGE);
  if (KEY) f.set("apiKey", KEY);
  for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== null && v !== "") f.set(k, String(v));
  let j;
  try {
    const r = await fetch(`${BASE}/api/light/server/1.0/${method}`, { method: "POST", body: f, redirect: "error", signal: AbortSignal.timeout(12000) });
    j = await r.json();
  } catch (e) { throw new GrowError(`${method}: אין תשובה מ-Grow (${e.name})`); }
  if (Number(j?.status) === 1) return j.data || {};
  if (!j?.err) throw new GrowError(`${method}: תשובה לא ברורה מ-Grow`);
  throw new GrowError(`${method}: ${String(j.err.message || j.err).slice(0, 160)}`, Number(j.err.id) || 0, true);
}
// Grow לא מקבלים תווים מיוחדים, ודורשים שם פרטי ומשפחה ונייד ישראלי.
const plain = (s) => String(s || "").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
export function payer(t) {
  const name = plain(t.contact?.name), biz = plain(t.name);
  const full = name.includes(" ") ? name : `${name || "לקוח"} ${biz || "SMI"}`;
  return { fullName: full.slice(0, 60), biz: biz.slice(0, 60), phone: String((t.test ? process.env.OWNER_NUMBER : t.ownerNumber) || "").replace(/\D/g, "").replace(/^972/, "0"), email: t.contact?.email || "" };
}
const payHost = (u) => { try { const x = new URL(u); return LOCAL ? x.hostname === "127.0.0.1" : x.protocol === "https:" && /(^|\.)(meshulam\.co\.il|grow\.link|grow\.business)$/.test(x.hostname); } catch { return false; } };
export const invoiceHost = (u) => { try { const x = new URL(u); return x.protocol === "https:" && /(^|\.)(meshulam\.co\.il|grow\.link|grow\.business)$/.test(x.hostname); } catch { return false; } };

export async function openProcess({ page, sum, who, back, notify, invoice, ref }) {
  const d = await call("createPaymentProcess", page, {
    userId: USER, chargeType: 1, sum, description: page === "month" ? "מנוי חודשי SMI Bot" : "SMI Bot",
    successUrl: back, cancelUrl: back, notifyUrl: notify, invoiceNotifyUrl: invoice, cField1: ref,
    "pageField[fullName]": who.fullName, "pageField[phone]": who.phone, "pageField[email]": who.email, "pageField[invoiceName]": who.biz
  });
  if (!d.processId || !d.processToken || !payHost(d.url)) throw new GrowError("createPaymentProcess: תשובה חסרה");
  return { processId: String(d.processId), processToken: String(d.processToken), url: String(d.url) };
}
const paidTx = (x) => Number(x?.statusCode) === 2 && x.transactionId && x.transactionToken;
const tidy = (x) => ({ id: String(x.transactionId).trim(), token: String(x.transactionToken).trim(), asmachta: String(x.asmachta || "").trim(), sum: Number(x.sum) });
/** כל החיובים שעברו בתשלום הזה, לפי Grow עצמם. */
export async function chargesOf(p) {
  const d = await call("getPaymentProcessInfo", p.page, { processId: p.processId, processToken: p.processToken });
  return [].concat(d.transactions || []).filter(paidTx).map(tidy);
}
/** פרטי חיוב אחד, ואישור ל-Grow שקיבלנו אותו. מחזיר את מספרי הוראת הקבע. */
export async function confirmCharge(page, tx) {
  const d = await call("getTransactionInfo", page, { transactionId: tx.id, transactionToken: tx.token });
  const pick = ["transactionTypeId", "paymentType", "sum", "firstPaymentSum", "periodicalPaymentSum", "paymentsNum", "allPaymentsNum", "paymentDate", "asmachta", "description", "fullName", "payerPhone", "payerEmail", "cardSuffix", "cardType", "cardTypeCode", "cardBrand", "cardBrandCode", "cardExp", "processId", "processToken"];
  await call("approveTransaction", page, { transactionId: tx.id, transactionToken: tx.token, ...Object.fromEntries(pick.map(k => [k, d[k]])) });
  return [d.directDebitId, d.recurringDebitId].map(x => String(x || "").replace(/\D/g, "")).filter(x => x && x !== "0");
}
export const stopOrder = (o) => call("updateDirectDebit", "", { userId: USER, transactionId: o.id, transactionToken: o.token, asmachta: o.asmachta, changeStatus: 2 });
export const refundCharge = (page, tx, sum) => call("refundTransaction", page, { userId: USER, transactionId: tx.id, transactionToken: tx.token, refundSum: sum });
export const hookKeyOk = (k) => !WEBHOOK_KEYS.length || WEBHOOK_KEYS.includes(String(k || ""));
