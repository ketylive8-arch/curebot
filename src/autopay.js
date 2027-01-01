// תשלומים בלי ידיים: מאשר תשלום, מחדש כל חודש, מטפל בחיוב שנכשל, מצרף קבלות, עוצר הוראת קבע ומחזיר כסף.
// הכלל: הודעה שמגיעה מבחוץ היא רק סימן לבדוק. מה ששולם נקבע לפי מה שחברת התשלומים עונה לשרת שלנו.
// שלוש חברות: SUMIT (prov: "sm", כרטיס אשראי), PayPal (prov: "pp") ו-Grow. "card" = מתחדש כל חודש לבד, אצל כולן.
import crypto from "node:crypto"; import fs from "node:fs"; import path from "node:path";
import { allTenants, getTenant, saveTenants, markPaid, markRenewed, cardFailed, setInvoice, markRefunded, todoDone, setMethod, DATA_DIR } from "./tenants.js";
import { billingState, daysLeft, priceOf, SITE } from "./billing.js";
import { growPages, payer, openProcess, chargesOf, confirmCharge, stopOrder, refundCharge, invoiceHost, GrowError } from "./grow.js";
import * as PAL from "./paypal.js"; import * as SUM from "./sumit.js";

const MIN = 60 * 1000, HOUR = 60 * MIN, DAY = 24 * HOUR, r2 = (n) => Math.round(n * 100) / 100, nis = (n) => `${Number.isInteger(n) ? n : n.toFixed(2)} ₪`;
const day = (n) => new Date(n).toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" });
/** השרת מחבר לכאן את השליחה בוואטסאפ. */
export const out = { customer: () => {}, kety: () => {} };
const hi = (t) => `היי ${t.contact?.name || ""}, כאן סמי.`;
const tell = (t, text) => { if (!t.test) out.customer(t, `${hi(t)} ${text}`); };
const area = `${SITE}/login`;

// הכתובת שמוסרים ל-Grow להודעות על חיובים וקבלות. החלק הסודי נוצר בשרת. קבלה שהגיעה לפני החיוב שלה מחכה כאן.
const FILE = path.join(DATA_DIR, "grow.json");
let box;
try { box = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { box = null; }
if (!box?.hook) { box = { hook: crypto.randomBytes(24).toString("hex"), invoices: [] }; keep(); }
function keep() { fs.writeFileSync(FILE + ".tmp", JSON.stringify(box), { mode: 0o600 }); fs.renameSync(FILE + ".tmp", FILE); }
export const hookPath = () => `/grow/hook/${box.hook}`;
export const hookOk = (s) => { const a = Buffer.from(String(s)), b = Buffer.from(box.hook); return a.length === b.length && crypto.timingSafeEqual(a, b); };

// פעולה אחת בכל רגע לכל לקוח, כדי ששתי הודעות יחד לא יירשמו פעמיים.
const busy = new Map();
function lock(id, fn) {
  const p = (busy.get(id) || Promise.resolve()).then(fn);
  const q = p.catch(() => {}); busy.set(id, q); q.then(() => { if (busy.get(id) === q) busy.delete(id); });
  return p;
}
const SELF = { pp: PAL, sm: SUM }, api = (x) => SELF[x?.prov], isPP = (x) => x?.prov === "pp"; // api ריק = Grow
const firm = (x) => ({ pp: "PayPal", sm: "SUMIT" })[x?.prov] || "Grow";
/** החברה שמחייבת עכשיו את הלקוח הזה. */
export const firmOf = (t) => firm(t?.grow?.orders.filter(o => !o.stop).at(-1) || t?.grow?.orders.at(-1));
/** SUMIT או PayPal מחוברים אצל הלקוח הזה: הכל מתחדש לבד, בלי דרכים ידניות. כשאין SUMIT, הכרטיס ליד PayPal הוא דרך Grow. */
export const selfPays = (t) => PAL.ppFor(t) || SUM.smFor(t);
/** אילו תשלומים נפתחים לבד אצל הלקוח הזה. */
export const payPages = (t) => selfPays(t) ? { ...(SUM.smFor(t) ? { card: "month" } : growPages(t).card && { card: growPages(t).card }), ...(PAL.ppFor(t) && { paypal: "month" }) } : growPages(t);
const charges = (p) => api(p) ? api(p).chargesOfSub(p) : chargesOf(p);
const G = (t) => t.grow ||= { pays: [], orders: [], tx: [] };

/** פותח דף תשלום אישי. הסכום נקבע כאן בלבד. */
export function openPay(id, via, now = Date.now()) {
  return lock(id, async () => {
    const t = getTenant(id), pages = payPages(t), page = Object.hasOwn(pages, via) && pages[via], prov = !selfPays(t) ? "" : via === "paypal" ? "pp" : SUM.smFor(t) ? "sm" : "", kind = prov ? "card" : via, s = billingState(t, now);
    if (!page || !s) throw new GrowError("אי אפשר לשלם כך במנוי הזה", 0, true);
    if (s.state === "active" && (t.test || via === "bit" || (s.auto && !t.billing.swap))) throw new GrowError("המנוי כבר פעיל", 0, true);
    const who = payer(t);
    if (!prov && !/^05\d{8}$/.test(who.phone)) throw new GrowError("לתשלום באשראי צריך מספר נייד ישראלי. אפשר לעדכן אותו בהגדרות.", 0, true);
    const g = G(t), sum = priceOf(t), open = g.pays.find(p => !p.done && !p.void && (p.prov || "") === prov && p.via === kind && p.sum === sum && now - p.at < 10 * MIN);
    if (open) return open.url;
    if (g.pays.filter(p => now - p.at < HOUR).length >= 6) throw new GrowError("פתחתם כמה דפי תשלום ברצף. נסו שוב בעוד שעה.", 0, true);
    const ref = crypto.randomBytes(20).toString("hex");
    const x = prov ? await SELF[prov].openSub({ sum, ref: ref.slice(0, 20), back: `${SITE}/pay/done`, test: !!t.test, who }) : await openProcess({ page, sum, who, ref: ref.slice(0, 12), back: `${SITE}/pay/done`, notify: `${SITE}/grow/paid/${ref}`, invoice: `${SITE}/grow/invoice/${ref}` });
    g.pays = [...g.pays.filter(p => !p.done || now - p.at < 40 * DAY), { ...x, ref, via: kind, page, sum, at: now }].slice(-30);
    saveTenants();
    return x.url;
  });
}
const byRef = (ref) => /^[a-f0-9]{40}$/.test(ref) ? allTenants().find(t => t.grow?.pays.some(p => p.ref === ref)) : null;
export const waiting = (t, now = Date.now()) => !!t?.grow?.pays.some(p => !p.done && !p.void && now - p.at < 30 * MIN);

/** ביטלו: תשלום שייכנס מדף שנשאר פתוח לא יפעיל את המנוי מחדש, אלא יוחזר. */
export function voidPays(t) { for (const p of t.grow?.pays || []) if (!p.done) p.void = true; }

/** שואלים את חברת התשלומים אם התשלומים הפתוחים נכנסו, ומפעילים את המנוי. */
export const settle = (id, now) => lock(id, () => settleNow(getTenant(id), now));
async function settleNow(t, now = Date.now()) {
  for (const p of t?.grow?.pays.filter(x => !x.done) || []) {
    p.checked = now;
    let list;
    try { list = await charges(p); } catch (e) { if (!e.sure || api(p)) console.error("[pay]", e.message); continue; }
    const paid = list.filter(x => !x.pending);
    if (paid.length) { await accept(t, p, paid[0], now); continue; }
    if (list.length) { if (!p.held) { p.held = true; saveTenants(); out.kety(`${t.name} שילם, אבל PayPal מחזיקים את הכסף ומחכים לאישור שלך. נכנסים ל-PayPal ומאשרים את התשלום, והמנוי יופעל לבד.`); } continue; }
    if (api(p)) await noPay(t, p, now);
  }
}
/** אישרו מנוי והחיוב הראשון לא עבר, או שביטלו בינתיים: סוגרים אותו, כדי שלא יחויבו פתאום אחר כך. */
async function noPay(t, p, now) {
  if (p.off) return;
  try {
    const s = await api(p).stateOfSub(p);
    if (!(s.ended || (s.on && (p.void || s.failing)))) return;
    if (!s.ended) await api(p).stopSub(p);
    const told = !p.void; p.off = now; p.void = true; saveTenants(); // ממשיכים לבדוק: אם בכל זאת נכנס כסף, הוא חוזר
    if (told && s.failing) tell(t, `התשלום לא עבר, ולא חויבתם. אפשר לנסות שוב, עם אמצעי תשלום אחר${isPP(p) ? " ב-PayPal" : ""}: ${area}`);
  } catch (e) { console.error("[pay]", e.message); }
}
const known = (g, x) => g.tx.find(y => (x.id && y.id === x.id) || (x.asmachta && y.asmachta === x.asmachta));
async function accept(t, p, x, now) {
  const g = t.grow;
  p.done = true;
  if (known(g, x)) return saveTenants();
  if (Math.abs(x.sum - p.sum) > 0.01) { saveTenants(); return out.kety(`${t.name}: ב-${firm(p)} נכנסו ${nis(x.sum)} במקום ${nis(p.sum)}. המנוי לא הופעל. צריך לבדוק.`); }
  const pp = isPP(p), own = api(p) && { prov: p.prov }, tx = { ...x, ...own, ...(own && { ok: true }), page: p.page, order: p.page === "month" ? p.processId : "", ref: p.ref, due: 0, back: 0, at: now };
  g.tx = [...g.tx, tx].slice(-60);
  const o = p.page === "month" && { ...own, processId: p.processId, processToken: p.processToken, page: p.page, id: x.id, token: x.token, asmachta: x.asmachta, dd: [], at: now };
  const on = p.void ? null : markPaid(t.id, p.via, now, pp ? "paypal" : ""), b = t.billing;
  if (o) g.orders = [...g.orders, { ...o, ...(!on && { stop: true }) }];
  if (on) { tx.row = b.history.at(-1).id; if (b.via === "card") b.live = true; }
  else tx.due = tx.sum; // כבר יש מנוי פעיל, או שביטלו בינתיים: התשלום חוזר במלואו
  saveTenants();
  await paper(t, tx);
  if (on) {
    tell(t, `התשלום של ${nis(p.sum)} התקבל, תודה. ${b.via === "card" ? `המנוי של ${t.name} פעיל ומתחדש כל חודש לבד. החיוב הבא: ${day(b.paidUntil)}.` : `המנוי של ${t.name} פעיל עד ${day(b.paidUntil)}.`}\n${pp ? "אישור התשלום נשלח אליכם מ-PayPal. המנוי" : own ? "המנוי" : "הקבלות"} באזור האישי: ${area}`);
    out.kety(`${t.name} שילם ${nis(p.sum)}. המנוי הופעל לבד.`);
  } else tell(t, `קיבלנו תשלום ${p.void ? "אחרי הביטול" : "כפול"} של ${nis(p.sum)}. אנחנו מחזירים אותו.`);
  if (!own) await confirm(t, tx);
  await work(t, now);
}
/** חשבונית מ-SUMIT: מבקשים את הקישור שלה ומצרפים לשורה. לא הגיע? מנסים שוב בסבב הבא, עד שלוש פעמים. */
async function paper(t, tx) {
  if (tx.doc && tx.row && !tx.inv && !tx.receipt && (tx.papers || 0) < 3) {
    tx.papers = (tx.papers || 0) + 1;
    try { const u = await api(tx).receiptOf(tx); if (u) tx.receipt = u; } catch (e) { console.error("[pay]", e.message); }
    saveTenants();
  }
  return attach(t, tx);
}
/** מאשרים ל-Grow שקיבלנו, ושומרים את מספר הוראת הקבע. אם לא הצליח, מנסים שוב בסבב הבא. */
async function confirm(t, tx) {
  if (tx.ok || !tx.token || (tx.asked || 0) >= 8) return;
  tx.asked = (tx.asked || 0) + 1;
  try { const dd = await confirmCharge(tx.page, tx), o = t.grow.orders.find(y => y.processId === tx.order); tx.ok = true; if (o && !o.dd.length) o.dd = dd; }
  catch (e) { console.error("[pay]", e.message); }
  saveTenants();
}

/** חיוב חודשי שעבר בהוראת קבע קיימת. */
function charged(t, o, x, now) {
  const g = t.grow, was = known(g, x);
  if (was) { for (const k of ["id", "token", "code", "receipt"]) if (!was[k] && x[k]) was[k] = x[k]; saveTenants(); return attach(t, was); }
  const tx = { ...x, ...(api(o) && { prov: o.prov, ok: true }), page: o.page, order: o.processId, due: 0, back: 0, at: now };
  g.tx = [...g.tx, tx].slice(-60);
  const b = t.billing, live = !o.stop && b.live && b.via === "card" && !b.canceled;
  if (!live) { tx.due = tx.sum; o.stop = true; delete o.stopped; saveTenants(); return out.kety(`${t.name}: ${firm(o)} חייבו ${nis(tx.sum)} אחרי שהמנוי נעצר. אני עוצר שוב ומחזיר את הכסף.`); }
  if (Math.abs(tx.sum - priceOf(t)) > 0.01) { saveTenants(); return out.kety(`${t.name}: החיוב החודשי ב-${firm(o)} היה ${nis(tx.sum)} במקום ${nis(priceOf(t))}. המנוי לא חודש. צריך לבדוק.`); }
  const wasDown = b.pastDue;
  tx.row = markRenewed(t.id, now);
  if (!tx.row) { saveTenants(); return out.kety(`${t.name}: הגיע מ-${firm(o)} חיוב נוסף של ${nis(tx.sum)} באמצע חודש ששולם. צריך לבדוק.`); }
  saveTenants(); attach(t, tx);
  tell(t, `${wasDown ? "החיוב עבר וחזרתי לענות. " : ""}החיוב החודשי של ${nis(tx.sum)} עבר. המנוי של ${t.name} פעיל עד ${day(b.paidUntil)}.${api(o) ? "" : `\nהקבלה באזור האישי: ${area}`}`);
}
async function sync(t, now) {
  t.grow.syncAt = now;
  for (const o of t.grow.orders) {
    if (o.stopped && now - o.stopped > 40 * DAY) continue;
    let list; try { list = await charges(o); } catch (e) { console.error("[pay]", e.message); continue; }
    for (const x of list) if (!x.pending) { charged(t, o, x, now); const tx = known(t.grow, x); if (tx?.doc && !tx.inv) await paper(t, tx); }
    if (api(o) && !o.stop && !o.stopped && !(o.prov === "sm" && now < t.billing.paidUntil)) await look(t, o, now); // ב-SUMIT כל שאלה נספרת, ושואלים רק כשהחיוב היה אמור להגיע
  }
}
/** מה קרה למנוי אצל חברת התשלומים: החיוב נכשל, או שהמנוי נעצר שם. */
async function look(t, o, now) {
  const b = t.billing;
  if (!b.live || b.canceled) return;
  let s; try { s = await api(o).stateOfSub(o); } catch (e) { return console.error("[pay]", e.message); }
  if (!s.ended) { if (s.failing) failed(t, now); return; }
  o.stop = true; o.stopped = now;
  if (setMethod(t.id, "", now)) { plan(t); tell(t, `${isPP(o) ? "ביטלתם את החידוש ב-PayPal" : "החיוב החודשי נעצר"}, ולא יהיו חיובים נוספים. ${now < b.paidUntil ? `אני ממשיך לענות עד ${day(b.paidUntil)}.` : "הפסקתי לענות."} אפשר לחזור בכל רגע: ${area}`); out.kety(`${isPP(o) ? `${t.name} עצר את החידוש ב-PayPal` : `${t.name}: החיוב החודשי נעצר ב-${firm(o)}`}. ${now < b.paidUntil ? `המנוי פעיל עד ${day(b.paidUntil)}.` : "המנוי הסתיים."}`); }
}
function failed(t, now) {
  const b = t.billing;
  if (!b?.live || b.canceled || b.pastDue) return;
  if (now < b.paidUntil) { b.failAt = now; return saveTenants(); } // הימים ששולמו נשארים
  if (!cardFailed(t.id, now)) return;
  tell(t, `החיוב החודשי של ${t.name} לא עבר, ולכן הפסקתי לענות ללקוחות.\n${firmOf(t)} ינסו לחייב שוב, ואם יעבור אחזור לענות לבד. אפשר גם לשלם עכשיו: ${area}`);
  out.kety(`${t.name}: החיוב החודשי לא עבר. הלקוח קיבל הודעה.`);
}

// ── הודעות מ-Grow ──
const digits = (v) => String(v || "").match(/\d+/)?.[0] || "";
const byOrder = (dd) => { for (const t of dd ? allTenants() : []) { const o = t.grow?.orders.find(x => x.dd.includes(dd)); if (o) return [t, o]; } return []; };
/** הודעה על חיוב חודשי, חיוב שנכשל או קבלה. מחזיר את סוג ההודעה. */
export async function onHook(m, now = Date.now()) {
  if (m.invoiceUrl || m.invoiceNumber) { invoice(m); return "invoice"; }
  const bad = m.regular_payment_id !== undefined, [t, o] = byOrder(digits(bad ? m.regular_payment_id : m.directDebitId));
  if (!t) return "";
  await lock(t.id, async () => {
    if (bad) { if (!o.stop) failed(t, now); return; }
    await sync(t, now); // רק מה ש-Grow עונים נרשם. הסכום והאישור שבהודעה עצמה לא נחשבים
    const a = String(m.asmachta || "").slice(0, 60);
    const was = a && known(t.grow, { asmachta: a });
    if (was && !was.code && m.transactionCode) { was.code = String(m.transactionCode).slice(0, 60); saveTenants(); attach(t, was); } // רק כדי להצמיד את הקבלה לחיוב שכבר אומת
    if (a && !was) { t.grow.look = { a, at: now }; saveTenants(); } // עוד לא מופיע אצלם: שואלים שוב בסבבים הבאים
    await work(t, now);
  });
  return bad ? "failed" : "charge";
}
/** הודעה מ-PayPal. לא מאמינים למה שכתוב בה: רק לוקחים את מספר המנוי, ושואלים את PayPal מה קרה. */
export async function onPaypal(m, now = Date.now()) {
  const id = String(m?.resource?.billing_agreement_id || m?.resource?.id || "");
  const t = /^I-\w{5,40}$/.test(id) && allTenants().find(x => x.grow?.pays.some(p => p.processId === id) || x.grow?.orders.some(o => o.processId === id));
  if (!t) return false;
  await lock(t.id, async () => {
    await settleNow(t, now); await sync(t, now);
    t.grow.syncAt = 0; // הרישום ב-PayPal מתעדכן לפעמים אחרי ההודעה: גם הסבב הבא בודק
    await work(t, now);
  });
  return true;
}
export const onPaid = (ref, now) => { const t = byRef(ref); if (t) settle(t.id, now).catch(e => console.error("[pay]", e.message)); return !!t; };
export function onInvoice(ref, m) { const t = byRef(ref); if (t) invoice({ ...m, ref }); return !!t; }
function invoice(m) {
  const v = { ref: m.ref || "", code: String(m.transactionCode || m.transactionId || ""), url: invoiceHost(m.invoiceUrl) ? String(m.invoiceUrl) : "", number: String(m.invoiceNumber || "").slice(0, 40), at: Date.now() };
  if (!v.url && !v.number) return;
  box.invoices = [...box.invoices.filter(x => v.at - x.at < 40 * DAY), v].slice(-300); keep();
  for (const t of allTenants()) for (const tx of t.grow?.tx || []) if (attach(t, tx)) return;
}
/** מצרף את הקבלה שהגיעה לשורה שלה בהיסטוריה של הלקוח. */
function attach(t, tx) {
  if (!tx.row || tx.inv) return false;
  if (tx.receipt) { tx.inv = setInvoice(t.id, tx.row, tx.receipt); saveTenants(); return tx.inv; }
  const first = tx.ref && !t.grow.tx.some(y => y !== tx && y.ref === tx.ref);
  const v = box.invoices.find(x => (x.code && [tx.id, tx.code, tx.token].includes(x.code)) || (first && x.ref === tx.ref && (!x.code || x.code === tx.id)));
  if (!v || !setInvoice(t.id, tx.row, v.url || v.number)) return false;
  tx.inv = true; box.invoices = box.invoices.filter(x => x !== v); keep(); saveTenants();
  return true;
}

// ── עצירת הוראת קבע והחזר ──
const want = (t) => { const b = t?.billing; return b?.canceled ? (b.canceled.refunded ? null : b.canceled) : b?.todo || null; };
/** מה נשאר לקטי לעשות ביד. ריק = הכל קורה לבד. */
export function byHand(t) {
  const w = want(t);
  if (!w) return null;
  const stuck = !!t.grow?.orders.some(o => o.stuck && !o.stopped), money = (t.grow?.tx || []).filter(x => x.stuck).reduce((n, x) => n + x.due, 0);
  const last = t.grow?.orders.at(-1);
  const r = { stop: !!((w.card || w.stop) && (w.hand || !t.grow)) || stuck, refund: r2((w.refund || 0) - (w.auto || 0) + money), firm: firm(last) };
  return r.stop || r.refund > 0 ? r : null;
}
/** מתרגם ביטול, החלפה או הסרה למה שצריך לקרות אצל חברת התשלומים. */
export function plan(t) {
  const g = t.grow, w = want(t), b = t.billing;
  if (!g || !w) return;
  const last = b.canceled || w.stop === "all" ? null : g.orders.filter(o => !o.stop).at(-1);
  for (const o of g.orders) if ((b.canceled || w.stop) && o !== last) o.stop = true;
  let need = r2((w.refund || 0) - (w.auto || 0));
  for (const tx of [...g.tx].reverse()) {
    const free = r2(tx.sum - tx.back - tx.due);
    if (need <= 0 || free <= 0 || (last && tx.order === last.processId)) continue;
    const n = Math.min(need, free); tx.due = r2(tx.due + n); w.auto = r2((w.auto || 0) + n); need = r2(need - n);
  }
  saveTenants();
}
/** SUMIT: אחרי התשלום הראשון נפתח החיוב של החודשים הבאים. לא הצליח? מנסים שוב לבד. */
async function renewal(t, o, now) {
  const b = t.billing;
  if (o.prov !== "sm" || o.sub || o.stop || t.test || !b.live || b.canceled || now < (o.open?.next || 0)) return;
  try { o.sub = await SUM.startRenewal(o, priceOf(t), b.paidUntil, now); delete o.open; }
  catch (e) {
    console.error("[pay]", e.message); later(o.open ||= {}, now); // בנפרד מהעצירה, כדי שביטול לא יחכה
    if (o.open.tries === 5) out.kety(`${t.name} שילם, אבל החיוב של החודש הבא עוד לא נפתח ב-SUMIT. אני ממשיך לנסות. אם לא יסתדר עד ${day(b.paidUntil)}, צריך לבדוק שם.`);
  }
  saveTenants();
}
const later = (x, now) => { x.tries = (x.tries || 0) + 1; x.next = now + Math.min(12 * HOUR, 10 * MIN * 3 ** (x.tries - 1)); };
export const carryOn = (id, now) => lock(id, () => work(getTenant(id), now));
async function work(t, now = Date.now()) {
  if (!t?.grow) return;
  plan(t);
  const g = t.grow;
  for (const o of g.orders) {
    if (!o.stop || o.stopped || o.stuck || now < (o.next || 0)) continue;
    try { await (api(o) ? api(o).stopSub(o) : stopOrder(o)); o.stopped = now; delete o.next; delete o.tries; }
    catch (e) {
      console.error("[pay]", e.message); later(o, now); // עצירה אפשר לבקש שוב בלי נזק
      if (o.tries === 6) { o.stuck = true; out.kety(`${t.name}: לא הצלחתי לעצור את החיוב החודשי ב-${firm(o)}. צריך לעצור אותה שם, ואז ללחוץ "טופל":\n${SITE}/#/c/${t.id}`); }
    }
    saveTenants();
  }
  for (const o of g.orders) await renewal(t, o, now);
  for (const tx of g.tx) {
    if (!(tx.due > 0) || tx.stuck || now < (tx.next || 0)) continue;
    if (tx.prov === "sm" && !tx.seen && g.tx.some(y => y !== tx && y.token === tx.token && y.seen && y.due > 0)) continue; // החזר אחד בכל פעם לכל כרטיס, כדי לא לבלבל ביניהם
    if (tx.sending && !api(tx)) { hold(t, tx, "לא ברור אם ההחזר עבר"); continue; } // השרת נפל באמצע ההחזר הקודם
    if (!api(tx) && tx.due < tx.sum && daysLeft(tx.at, now) === 0) continue; // Grow לא מחזירים חלק מהסכום ביום החיוב עצמו. מחר
    if (!tx.token) { await sync(t, now); if (!tx.token) { hold(t, tx, "חסרים פרטי החיוב"); continue; } }
    const n = (((isPP(tx) && tx.sending) || tx.seen) && tx.n) || tx.due; // ניסיון נוסף הוא תמיד בדיוק אותו החזר, והוא מתבצע פעם אחת
    tx.sending = now; tx.n = n; if (tx.prov === "sm") tx.next = now + 10 * MIN; saveTenants(); // נפל באמצע: לא בודקים שוב לפני שההחזר הספיק להירשם אצלם
    try {
      await (tx.prov === "sm" ? SUM.refundSub(tx, n, saveTenants) : isPP(tx) ? PAL.refundSub(tx, n, `sami-refund-${tx.id}-${tx.no || 0}-${Math.round(tx.back * 100)}-${Math.round(n * 100)}`) : refundCharge(tx.page, tx, n));
      tx.back = r2(tx.back + n); tx.due = r2(tx.due - n); g.done = r2((g.done || 0) + n); for (const k of ["sending", "next", "tries", "n", "seen"]) delete tx[k];
    }
    catch (e) {
      console.error("[pay]", e.message);
      if (e.sure) { delete tx.sending; tx.no = (tx.no || 0) + 1; } // סירוב ברור: הניסיון הבא הוא בקשה חדשה
      if (!api(tx) && (!e.sure || [110, 210].includes(e.code))) hold(t, tx, "לא ברור אם ההחזר עבר"); // לא מנסים שוב לבד, כדי לא להחזיר פעמיים
      else { later(tx, now); if (tx.tries >= 8) hold(t, tx, `${firm(tx)} לא אישרו את ההחזר. אולי אין מספיק יתרה`); }
    }
    saveTenants();
  }
  if (g.orders.some(o => o.stop && !o.stopped) || g.tx.some(x => x.due > 0)) return;
  const w = want(t), back = g.done || 0;
  if (w && !byHand(t)) { t.billing.canceled ? markRefunded(t.id, now) : todoDone(t.id, now); }
  if (back) { delete g.done; saveTenants(); tell(t, `ההחזר של ${nis(back)} בוצע, באותה דרך שבה שילמתם.`); }
}
function hold(t, tx, why) {
  tx.stuck = true; delete tx.sending; saveTenants();
  out.kety(`${t.name}: ${why}. לבדוק ב-${firm(tx)}, ואם צריך להחזיר שם ${nis(tx.due)}. ואז ללחוץ "טופל":\n${SITE}/#/c/${t.id}`);
}
/** קטי סימנה שטיפלה: לא עוצרים ולא מחזירים שוב. */
export function handled(t, now = Date.now()) {
  if (!t?.grow) return;
  for (const o of t.grow.orders) if (o.stop) o.stopped ||= now;
  for (const x of t.grow.tx) if (x.due) { x.back = r2(x.back + x.due); x.due = 0; for (const k of ["stuck", "sending", "n", "seen"]) delete x[k]; }
  saveTenants();
}
/** יש עוד הוראת קבע פתוחה או כסף בדרך: אסור למחוק את החשבון. */
export const openMoney = (t) => !!t?.grow && (t.grow.orders.some(o => !o.stopped) || t.grow.tx.some(x => x.due > 0));

/** סבב קבוע: גם אם אף הודעה לא הגיעה, הכל מתעדכן. */
export async function round(now = Date.now()) {
  for (const { id } of allTenants().filter(t => t.grow)) await lock(id, async () => {
    const t = getTenant(id), g = t?.grow, b = t?.billing;
    if (!g || !b) return;
    if (g.pays.some(p => !p.done && now - p.at < (p.prov === "sm" ? DAY : 7 * DAY) && now - (p.checked || 0) > (now - p.at < 2 * HOUR ? (p.prov === "sm" ? 20 : 4) * MIN : 6 * HOUR))) await settleNow(t, now); // דף של SUMIT נסגר אחרי שעה
    for (const tx of g.tx) if (tx.doc && now - tx.at < 3 * DAY) await paper(t, tx);
    for (const tx of g.tx) if (!tx.ok && now - tx.at < 3 * DAY) await confirm(t, tx);
    if (g.look) {
      if (now - (g.syncAt || 0) > 4 * MIN) await sync(t, now);
      const found = known(g, { asmachta: g.look.a });
      if (found || now - g.look.at > DAY) { delete g.look; saveTenants(); if (!found) out.kety(`${t.name}: הגיעה הודעה על חיוב, אבל ב-Grow הוא לא מופיע. לא נרשם תשלום. כדאי להציץ שם.`); }
    }
    if (b.live && b.via === "card" && !b.canceled && now > b.paidUntil - DAY && now < b.paidUntil + 20 * DAY) {
      if (now - (g.syncAt || 0) > (b.pastDue && g.orders.at(-1)?.prov === "sm" ? DAY : 6 * HOUR)) await sync(t, now);
      if (now >= b.paidUntil && !b.pastDue) {
        if (b.failAt) failed(t, now);
        else if (now > b.paidUntil + 10 * DAY) failed(t, now);
        else if (now > b.paidUntil + 3 * DAY && g.asked !== b.paidUntil) { g.asked = b.paidUntil; saveTenants(); out.kety(`${t.name}: עוד לא הגיע מ-${firmOf(t)} אישור על החיוב החודשי. סמי ממשיך לענות בינתיים. כדאי להציץ שם.`); }
      }
    }
    await work(t, now);
  }).catch(e => console.error("[pay]", e.message));
}
