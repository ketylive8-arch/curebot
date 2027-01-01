// ============================================================
//  רשימת החיבורים (משתמשים) — כל חיבור = מספר וואטסאפ אחד + קוד גישה משלו.
//  נשמר בדיסק הקבוע (DATA_DIR/tenants.json). קודי הגישה נשמרים רק כ-hash
//  (scrypt), כך שגם מי שרואה את הקובץ לא יכול לשחזר אותם.
// ============================================================
import { addMonths, billingState, newBilling, PAID_DAYS, PRICE_ILS, priceOf, refundOf, TRIAL_DAYS, periodEnd } from "./billing.js";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { defaultProfile, sanitizeProfile } from "./business.js";

export const DATA_DIR = process.env.DATA_DIR || (fs.existsSync("/data") ? "/data" : path.join(process.cwd(), "data"));
const FILE = path.join(DATA_DIR, "tenants.json");

fs.mkdirSync(DATA_DIR, { recursive: true });

function load() {
  try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return []; }
}
function save(list) {
  const tmp = FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(list, null, 2));
  fs.renameSync(tmp, FILE); // כתיבה אטומית — לא משאירה קובץ חצי-כתוב
}

let tenants = load();
// הגירה: חיבורים ישנים בלי סימון בעלות — הראשון הוא של קטי (המנהלת), השאר פרטיים.
if (tenants.length && tenants.every(t => t.adminOwned === undefined)) {
  tenants.forEach((t, i) => { t.adminOwned = i === 0; });
  save(tenants);
}
// הגירה: חיבור בלי פרופיל — החיבור של קטי עונה בשיטת CureMindset, אחרים כעסק כללי.
if (tenants.some(t => !t.profile)) {
  tenants.forEach(t => { if (!t.profile) t.profile = defaultProfile(t.adminOwned ? "curemindset" : "business", t.name); });
  save(tenants);
}

// הנחיות הקמפיין של שגב מרקטינג (סוכן AI לוואטסאפ) — נכתבות פעם אחת, רק אם השדה ריק. אחר כך עורכים במסך העסק.
const SEGEV_NOTES = `עכשיו רץ קמפיין על סוכן AI לוואטסאפ לעסקים: מענה חכם ללקוחות של העסק, בשם העסק, 24 שעות ביממה, ברקע. רוב הפונים מגיעים מהקמפיין.
המטרה: להוביל כל פונה בשיחה טבעית, צעד אחרי צעד, עד שיחת התאמה.
- קודם להבין את העסק: מה הוא עושה, איך מגיעות אליו פניות היום (וואטסאפ, טלפון, טפסים), כמה פניות בערך, ומה קורה כשאין מי שיענה (ערב, שבת, באמצע עבודה).
- לחבר את התועלת לעסק הספציפי שלו: הסוכן עובד ברקע 24 שעות, עונה מיד לכל פנייה גם בלילה ובשבת, לא מפספס לידים, מוביל אותם לפגישה, וחוסך זמן של מענה ידני וכסף על מזכירה או נציג. להדגיש 24 שעות, חיסכון בזמן ובכסף — אבל כל פעם בזווית אחרת שקשורה למה שהוא סיפר, ולא באותו משפט.
- אפשר לציין כשזה מתאים שהשיחה הזו עצמה מתנהלת עם סוכן כזה, ככה זה נראה אצלו בעסק.
- מחירים: לא נוקבים במספרים בצ'אט. אם שואלים — המחיר שפורסם בפלייר של הקמפיין, וכל השאר (התאמות, היקף, חיבורים למערכות) נקבע בשיחת התאמה קצרה.
- כשיש עניין, או אחרי שהבנת את העסק — להציע שיחת התאמה קצרה. את הקישור שולחים רק כשרוצים לקבוע.`;
const SEGEV_ID = "e81eafb79c";
{
  const sg = tenants.find(t => t.id === SEGEV_ID || t.ownerNumber === "972542306016");
  if (sg && sg.profile && !sg.profile.salesNotes) { sg.profile.salesNotes = SEGEV_NOTES; save(tenants); }
}

export function hashCode(code) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(code), salt, 32).toString("hex");
  return `${salt}:${hash}`;
}
export function checkCode(code, stored) {
  if (!stored || !code) return false;
  const [salt, hash] = String(stored).split(":");
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(String(code), salt, 32);
  const real = Buffer.from(hash, "hex");
  return real.length === test.length && crypto.timingSafeEqual(real, test);
}
function newCode() {
  // 6 ספרות — קל להקליד בטלפון, מוגן בהגבלת ניסיונות בשרת.
  return String(crypto.randomInt(0, 1000000)).padStart(6, "0");
}
function normPhone(p) {
  const d = String(p || "").replace(/\D/g, "");
  if (!d) return "";
  return d.startsWith("972") ? d : "972" + d.replace(/^0/, "");
}

/** מה שמותר להחזיר לדפדפן — בלי ה-hash של הקוד */
export function publicTenant(t) {
  if (!t) return null;
  const { codeHash, once, hubspot, crm, b2b, grow, ...rest } = t; // grow: מזהי תשלומים, אף פעם לא יוצאים מהשרת
  // המפתחות של HubSpot / ה-CRM לא יוצאים מהשרת — רק אם מחובר, לאיזו מערכת ומה התקלה האחרונה.
  return {
    ...rest,
    hubspot: { connected: !!hubspot?.token, error: hubspot?.error || "", at: hubspot?.at || null },
    b2b: b2b ? { ok: !b2b.error, email: b2b.email || "", error: b2b.error || "", at: b2b.at || null } : null,
    crm: crm?.provider ? { connected: true, provider: crm.provider, account: crm.account || "", boardId: crm.boardId || "", phoneCol: !!crm.phoneCol, error: crm.error || "", at: crm.at || null } : { connected: false }
  };
}

/** הטוקן של HubSpot לחיבור (או של HUBSPOT_TOKEN בשרת לחיבור של קטי). */
export function hubspotToken(id) {
  const t = getTenant(id);
  return t?.hubspot?.token || (t?.adminOwned ? process.env.HUBSPOT_TOKEN || "" : "");
}
export function setHubspot(id, token) {
  const t = getTenant(id);
  if (!t) return null;
  t.hubspot = token ? { token, at: new Date().toISOString(), error: "" } : undefined;
  save(tenants);
  return publicTenant(t);
}
export function setHubspotError(id, error) {
  const t = getTenant(id);
  if (!t?.hubspot || (t.hubspot.error || "") === (error || "")) return;
  t.hubspot.error = error || "";
  save(tenants);
}

/** הגדרות ה-CRM של חיבור (כולל מפתחות — לשימוש בשרת בלבד). */
export function crmConfig(id) {
  const c = getTenant(id)?.crm;
  return c?.provider ? c : null;
}
export function setCrm(id, cfg) {
  const t = getTenant(id);
  if (!t) return null;
  t.crm = cfg ? { ...cfg, at: new Date().toISOString(), error: "" } : undefined;
  save(tenants);
  return publicTenant(t);
}
export function setCrmError(id, error) {
  const t = getTenant(id);
  if (!t?.crm || (t.crm.error || "") === (error || "")) return;
  t.crm.error = error || "";
  save(tenants);
}

export const listTenants = () => tenants.map(publicTenant);
/** לשימוש פנימי של השרת בלבד (autopay.js). */
export const allTenants = () => tenants;
export const saveTenants = () => save(tenants);
export const getTenant = (id) => tenants.find(t => t.id === id) || null;
export const authDirOf = (id) => path.join(DATA_DIR, "tenants", id, "auth");

/**
 * adminOwned=true: החיבור של קטי עצמה — היא רואה את הפניות שלו.
 * adminOwned=false (ברירת מחדל): חיבור של מישהו אחר — קטי רואה רק סטטוס ומספרים, אף פעם לא תוכן.
 */
export function createTenant({ name, ownerNumber, adminOwned = false, kind, pending = false, contactName = "", email = "", about = "", plan = null, target = null, source = "", agreed = null }) {
  const id = crypto.randomBytes(5).toString("hex");
  const code = newCode();
  const t = {
    id,
    name: String(name || "חיבור חדש").slice(0, 60),
    ownerNumber: normPhone(ownerNumber),
    codeHash: hashCode(code),
    adminOwned: !!adminOwned,
    profile: defaultProfile(adminOwned && kind ? kind : "business", name),
    settings: { active: true, onlyNonContacts: true },
    createdAt: new Date().toISOString()
  };
  if (!adminOwned) t.profile.avatar = "smi"; // לקוח חדש פוגש את סמי, ויכול לבחור דמות אחרת
  // נרשם/ה לבד בקישור ההרשמה: ממתין לאישור של קטי. עד האישור אין חיבור לוואטסאפ ואין שימוש ב-Claude.
  if (pending) {
    t.approved = false;
    t.contact = { name: String(contactName || "").trim().slice(0, 60), email: String(email || "").trim().slice(0, 120), ...(source && { source }) };
    if (agreed) t.agreed = agreed; // מתי אושרו תנאי השימוש, ובאיזה נוסח
    if (about) t.profile = sanitizeProfile({ ...t.profile, about: String(about).slice(0, 1500) }, t.profile);
  }
  if (plan) t.plan = { id: plan.id, name: plan.name, price: plan.price, leads: plan.leads, trial: true, paid: 0, since: new Date().toISOString() };
  if (target) t.target = { sectors: (target.sectors || []).slice(0, 10).map(x => String(x).slice(0, 60)), regions: String(target.regions || "").slice(0, 120), businessType: String(target.businessType || "").slice(0, 80) };
  tenants.push(t);
  save(tenants);
  return { tenant: publicTenant(t), code };
}

/** byAdmin=true על חיבור פרטי: המנהלת לא יכולה לשנות לאן נשלחות ההתראות (שלא תופנה אליה). */
export function updateTenant(id, patch, { byAdmin = false } = {}) {
  const t = getTenant(id);
  if (!t) return null;
  if (byAdmin && !t.adminOwned) delete patch.ownerNumber;
  if (typeof patch.name === "string" && patch.name.trim()) t.name = patch.name.trim().slice(0, 60);
  if (patch.ownerNumber !== undefined) t.ownerNumber = normPhone(patch.ownerNumber);
  if (patch.contact) t.contact = { ...t.contact, name: patch.contact.name.slice(0, 60), email: patch.contact.email };
  if (patch.profile && typeof patch.profile === "object") {
    const was = t.profile?.kind;
    t.profile = sanitizeProfile(patch.profile, t.profile);
    if (!t.adminOwned && was !== "curemindset") t.profile.kind = "business"; // התוכן של קטי לא עובר לבוט של לקוח
  }
  if (!t.adminOwned && t.profile?.avatar === "curety") t.profile.avatar = ""; // קיורטי שמורה לבוט של קטי
  if (patch.settings && typeof patch.settings === "object") {
    for (const k of ["active", "onlyNonContacts"]) {
      if (typeof patch.settings[k] === "boolean") t.settings[k] = patch.settings[k];
    }
  }
  save(tenants);
  return publicTenant(t);
}

export const isApproved = (t) => !!t && t.approved !== false;

/** חשבון בדיקה: נכנסים אליו פעם אחת בקישור, משלמים סכום קטן ומבטלים. בלי וואטסאפ. קישור קודם שלא נפתח נמחק. */
const onceHash = (k) => crypto.createHash("sha256").update(String(k)).digest("hex");
export function createTest(plan, now = Date.now(), givenKey = "") {
  for (const t of tenants.filter(x => x.test && x.once)) removeTenant(t.id);
  const { tenant } = createTenant({ name: "חשבון בדיקה", plan: { ...plan, price: 1 } }), t = getTenant(tenant.id), key = /^[a-f0-9]{48}$/.test(givenKey) ? givenKey : crypto.randomBytes(24).toString("hex");
  Object.assign(t, { test: true, once: { hash: onceHash(key), until: now + 24 * 3600 * 1000 } });
  startBilling(t.id); save(tenants);
  return { id: t.id, key };
}
/** הקישור נפתח: מחזיר את החשבון פעם אחת בלבד. */
export function openTest(key, now = Date.now()) {
  const h = onceHash(key), t = tenants.find(x => x.test && x.once?.hash === h);
  if (!t || now > t.once.until) return null;
  delete t.once; save(tenants);
  return t.id;
}
// ימי הניסיון ניתנים פעם אחת לכל מספר וואטסאפ, גם אם החשבון נמחק ונרשמים שוב. נשמר רק מזהה מגובב, לא המספר עצמו.
const TRIALS = path.join(DATA_DIR, "trials.json");
let trials;
try { trials = JSON.parse(fs.readFileSync(TRIALS, "utf8")); } catch { trials = { key: crypto.randomBytes(32).toString("hex"), used: {} }; }
const trialKey = (n) => crypto.createHmac("sha256", trials.key).update(normPhone(n)).digest("hex");
function noteTrial(id, ...nums) {
  let add = false;
  for (const n of nums) if (normPhone(n) && !trials.used[trialKey(n)]) { trials.used[trialKey(n)] = id; add = true; }
  if (add) { fs.writeFileSync(TRIALS + ".tmp", JSON.stringify(trials)); fs.renameSync(TRIALS + ".tmp", TRIALS); }
}
const usedTrial = (id, ...nums) => nums.some(n => { const x = normPhone(n) && trials.used[trialKey(n)]; return x && x !== id; });
const noTrial = (b, now) => { b.since = now - TRIAL_DAYS * 24 * 3600 * 1000; b.again = true; };
for (const t of tenants) if (t.billing && (t.billing.since || t.billing.paidUntil)) noteTrial(t.id, t.ownerNumber); // מי שהתחיל לפני שזה נוסף
export function startBilling(id, now = Date.now()) {
  const t = getTenant(id);
  if (!t || t.billing) return;
  t.billing = newBilling(0);
  if (usedTrial(id, t.ownerNumber)) noTrial(t.billing, now);
  save(tenants);
}
/** הוואטסאפ התחבר: מכאן נספרים ימי הניסיון. חיבור חוזר לא מתחיל אותם מחדש. */
export function startTrial(id, now = Date.now(), me = "") {
  const t = getTenant(id), b = t?.billing;
  if (!b) return;
  if (!b.since && !b.paidUntil && !b.canceled) { if (usedTrial(id, t.ownerNumber, me)) noTrial(b, now); else b.since = now; save(tenants); }
  noteTrial(id, t.ownerNumber, me);
}
/** מי שאושר לפני השינוי ועוד לא חיבר וואטסאפ אף פעם: הימים שלו לא נספרים. */
export function holdTrial(id) {
  const b = getTenant(id)?.billing;
  if (b?.since && !b.paidUntil && !b.canceled && !b.used && !b.again) { b.since = 0; delete b.reminded; save(tenants); }
}
export function markReminded(id) {
  const t = getTenant(id);
  if (t?.billing) { t.billing.reminded = t.billing.paidUntil || Date.now(); save(tenants); }
}
export function markEnded(id) {
  const b = getTenant(id)?.billing;
  if (b) { b.ended = periodEnd(getTenant(id)); save(tenants); }
}
export function addReply(id) {
  const t = getTenant(id);
  if (t?.billing) { t.billing.used++; save(tenants); }
}
/** שורה בהיסטוריית החיובים שהלקוח רואה. type: paid | renew | failed | cancel | refund | method */
function note(b, type, x = {}, now = Date.now()) {
  b.seq = (b.seq || 0) + 1;
  b.history = [...(b.history || []), { id: b.seq, at: now, type, ...x }].slice(-60);
}
const METHODS = ["card", "bit", "paypal"];
/** משהו שקטי צריכה לעשות ב-Grow: לעצור הוראת קבע ("all"), לוודא שנשארה רק אחת ("old"), או להחזיר כסף. */
function addTodo(b, stop, refund, now) {
  if (!stop && !refund) return;
  // auto = כמה מההחזר כבר נמסר לטיפול אוטומטי. hand = הוראת קבע מהקישור הישן, שרק קטי יכולה לעצור.
  b.todo = { at: now, stop: stop || b.todo?.stop || "", refund: Math.round(((b.todo?.refund || 0) + refund) * 100) / 100, auto: b.todo?.auto || 0, ...((b.todo?.hand || (stop && b.via === "card" && !b.live)) && { hand: true }) };
}
/** קטי אישרה שהתשלום נכנס, והמונה מתאפס.
 *  via="card": מתחדש לבד כל חודש, ב-Grow או ב-PayPal (prov="paypal"). אחרת תשלום חד-פעמי ל-30 יום. */
export function markPaid(id, via = "", now = Date.now(), prov = "") {
  const t = getTenant(id), b = t?.billing;
  if (!b) return null;
  const test = !!t.test;
  if (test && b.paidUntil > now && !b.canceled) return null;
  if (b.via === "card" && !b.canceled && !b.pastDue && !(b.swap && via === "card")) return null; // כבר מתחדש לבד
  const was = prov || (METHODS.includes(via) ? via : METHODS.includes(b.claimedVia) && b.claimedVia !== "card" ? b.claimedVia : "");
  if (b.canceled) { const c = b.canceled; if (!c.refunded) { addTodo(b, c.card ? "old" : "", c.refund || 0, now); if (b.todo) { b.todo.auto = c.auto || 0; if (c.hand || (c.card && c.auto === undefined)) b.todo.hand = true; else delete b.todo.hand; } } } // ביטל וחזר לפני שהטיפול הסתיים
  // עבר לאשראי באמצע חודש ששולם (או החליף כרטיס): ההוראה החדשה מחייבת מהיום, ולכן הימים שנשארו מוחזרים
  else if (via === "card" && b.paidUntil > now && !b.pastDue) addTodo(b, b.via === "card" ? "old" : "", refundOf(t, now).amount, now);
  else if (via === "card" && b.pastDue) addTodo(b, "old", 0, now);
  // ימי הניסיון שעוד לא נוצלו לא הולכים לאיבוד: בביט וב-PayPal החודש מתחיל אחריהם, ובאשראי (שמחויב מהיום) הם נזקפים בהחזר
  const DAY = 24 * 3600 * 1000, fresh = !b.canceled && !b.paidUntil && !test;
  let free = 0;
  if (fresh) free = b.since ? b.since + TRIAL_DAYS * DAY - now : usedTrial(id, t.ownerNumber) ? 0 : TRIAL_DAYS * DAY;
  else if (!b.canceled && b.free) free = b.pastDue ? b.free : b.months > 1 ? 0 : b.periodStart + b.free - now; // בהחלפת כרטיס השאר כבר בהחזר
  else if (!b.canceled) free = (b.freeUntil || 0) - now;
  free = Math.max(0, free);
  if (fresh) noteTrial(id, t.ownerNumber);
  const from = b.canceled || b.via === "card" ? 0 : b.paidUntil; // אחרי ביטול הימים שהוחזרו לא נספרים שוב
  if (via !== "card" && b.via === "card") addTodo(b, "all", 0, now); // החיוב באשראי נכשל ושילמו בדרך אחרת
  for (const k of ["canceled", "claimedAt", "claimedVia", "pastDue", "via", "anchor", "months", "periodStart", "swap", "warned", "live", "failAt", "free", "freeUntil", "prov", "want"]) delete b[k];
  if (via === "card" && !test) Object.assign(b, { via, ...(prov && { prov }), anchor: now, months: 1, periodStart: now, paidUntil: addMonths(now, 1), ...(free && { free }) });
  else { b.paidUntil = Math.max(from, now + free) + PAID_DAYS * DAY; if (free) b.freeUntil = now + free; }
  b.used = 0;
  if (was) b.method = was;
  note(b, "paid", { via: was, amount: priceOf(t) }, now);
  if (t.plan) { t.plan.trial = false; t.plan.paid = t.plan.price; }
  save(tenants);
  return publicTenant(t);
}
/** חודש חדש בהוראת קבע. מחזיר את מי שהתחדש, כדי שקטי תוודא שהחיוב עבר. */
export function renewCards(now = Date.now()) {
  const out = [];
  for (const t of tenants) {
    const b = t.billing;
    if (b?.via !== "card" || b.live || b.canceled || b.pastDue || now < b.paidUntil) continue; // live: מתחדש רק כש-Grow מאשרים
    while (now >= b.paidUntil) { b.periodStart = b.paidUntil; b.paidUntil = addMonths(b.anchor, ++b.months); note(b, "renew", { via: "card", amount: PRICE_ILS }, b.periodStart); }
    b.used = 0; delete b.warned;
    out.push(t);
  }
  if (out.length) save(tenants);
  return out;
}
/** Grow אישרו שהחיוב החודשי עבר. מחזיר את מספר השורה בהיסטוריה, או 0 אם החודש הזה כבר שולם. */
export function markRenewed(id, now = Date.now()) {
  const b = getTenant(id)?.billing;
  if (b?.via !== "card" || b.canceled || now < b.paidUntil - 5 * 24 * 3600 * 1000) return 0;
  b.periodStart = b.paidUntil; b.paidUntil = addMonths(b.anchor, ++b.months); b.used = 0;
  for (const k of ["warned", "pastDue", "failAt"]) delete b[k];
  note(b, "renew", { via: b.prov || "card", amount: PRICE_ILS }, now);
  save(tenants);
  return b.seq;
}
/** החיוב החודשי באשראי נכשל: הבוט עוצר עד שמשלמים. */
export function cardFailed(id, now = Date.now()) {
  const b = getTenant(id)?.billing;
  if (b?.via !== "card" || b.canceled || b.pastDue) return false;
  b.pastDue = true;
  const last = b.history?.at(-1);
  if (last?.type === "renew" && !b.live) Object.assign(last, { type: "failed", at: now }); // החיוב שנרשם לא באמת עבר
  else note(b, "failed", { via: b.prov || "card", amount: PRICE_ILS }, now);
  save(tenants);
  return true;
}
/** הלקוח מוסיף, מחליף או מסיר אמצעי תשלום. method: card | bit | paypal | "" (להסיר) | "keep" (לבטל החלפת כרטיס).
 *  החיוב עצמו קורה ב-Grow, בביט או ב-PayPal; כאן נרשמת הבחירה, ומה שצריך לעצור אצל הספק. */
export function setMethod(id, method, now = Date.now(), prov = "") {
  const b = getTenant(id)?.billing;
  if (!b || b.canceled || !["", "keep", ...METHODS].includes(method)) return null;
  const card = b.via === "card";
  let stop = false;
  if (method === "keep") { delete b.swap; delete b.claimedAt; delete b.claimedVia; }
  else if (card && !b.pastDue && method === "card") { b.swap = { at: now, to: prov || "card" }; delete b.claimedAt; delete b.claimedVia; }
  else {
    if (card && method !== "card") { // המנוי נשאר עד סוף החודש ששולם, ולא מתחדש
      stop = true;
      if (b.pastDue) b.paidUntil = Math.min(b.paidUntil, now);
      else if (b.free) { b.periodStart += b.free; b.paidUntil += b.free; if (b.periodStart > now) b.freeUntil = b.periodStart; } // לא מתחדש יותר: הימים החינמיים מתווספים בסוף
      addTodo(b, "all", 0, now);
      for (const k of ["via", "anchor", "months", "pastDue", "swap", "live", "failAt", "free", "prov"]) delete b[k];
    }
    delete b.want;
    if (method) b.method = prov || method; else delete b.method;
    if (prov) b.want = true; // בחרו לחדש לבד ועוד לא אישרו ב-PayPal
    note(b, "method", { via: prov || method }, now);
  }
  save(tenants);
  return { stop };
}
/** ביטולים שבהם צריך עוד לעצור הוראת קבע ב-Grow. כל אחד חוזר פעם ביום עד שקטי מסמנת שטופל. */
export function cardsToStop(now = Date.now()) {
  const out = tenants.filter(t => { const c = t.billing?.canceled; return c?.card && !c.refunded && now - (c.nagged || c.at) >= 24 * 3600 * 1000; });
  out.forEach(t => { t.billing.canceled.nagged = now; });
  if (out.length) save(tenants);
  return out;
}
/** אותו דבר למי שהחליף או הסיר כרטיס והמנוי שלו נמשך. */
export function todosDue(now = Date.now()) {
  const out = tenants.filter(t => { const d = t.billing?.todo; return d && now - (d.nagged || d.at) >= 24 * 3600 * 1000; });
  out.forEach(t => { t.billing.todo.nagged = now; });
  if (out.length) save(tenants);
  return out;
}
export function todoDone(id, now = Date.now()) {
  const b = getTenant(id)?.billing;
  if (!b?.todo) return false;
  if (b.todo.refund) note(b, "refund", { amount: b.todo.refund }, now);
  delete b.todo; save(tenants);
  return true;
}
/** קישור או מספר חשבונית לשורה בהיסטוריה. ריק = מסיר. */
export function setInvoice(id, row, invoice) {
  const r = getTenant(id)?.billing?.history?.find(x => x.id === Number(row) && ["paid", "renew", "refund"].includes(x.type));
  const v = String(invoice || "").trim();
  if (!r || (v && !(/^https:\/\/[^\s"'<>]{4,290}$/.test(v) || /^[\p{L}\p{N} ./#-]{1,40}$/u.test(v)))) return false;
  if (v) r.invoice = v; else delete r.invoice;
  save(tenants);
  return true;
}

/** ביטול מיידי: הבוט מפסיק לענות, וההחזר היחסי נרשם כדי שקטי תבצע אותו. */
export function cancelBilling(id, now = Date.now()) {
  const t = getTenant(id), b = t?.billing;
  if (!b || b.canceled) return null;
  if (b.pastDue) { b.paidUntil = Math.min(b.paidUntil, now); delete b.free; } // החודש הזה לא שולם
  const r = refundOf(t, now), amount = Math.round((r.amount + (b.todo?.refund || 0)) * 100) / 100; // כולל החזר קודם שעוד לא בוצע
  const wasPaid = b.paidUntil > 0;
  b.canceled = { at: now, days: r.days, refund: amount, ...(!t.test && (b.via === "card" || b.claimedVia === "card" || b.todo?.stop) && { card: true }) };
  b.canceled.auto = b.todo?.auto || 0;
  if (b.canceled.card && (b.todo?.hand || !b.live && (b.via === "card" || b.claimedVia === "card"))) b.canceled.hand = true;
  for (const k of ["pastDue", "todo", "swap", "failAt", "free", "freeUntil"]) delete b[k];
  note(b, "cancel", { amount }, now);
  save(tenants);
  return { days: r.days, amount, wasPaid, claimed: !!b.claimedAt, card: !!b.canceled.card };
}
export function markRefunded(id, now = Date.now()) {
  const b = getTenant(id)?.billing;
  if (!b?.canceled || b.canceled.refunded) return false;
  b.canceled.refunded = true;
  if (b.canceled.refund) note(b, "refund", { amount: b.canceled.refund }, now);
  save(tenants);
  return true;
}
/** הלקוח לחץ "שילמתי". מחזיר false אם כבר דיווח בשעה האחרונה. לא מפעיל את המנוי. */
export function claimPaid(id, via = "", now = Date.now()) {
  const t = getTenant(id);
  if (!t?.billing || now - (t.billing.claimedAt || 0) < 3600 * 1000) return false;
  t.billing.claimedAt = now;
  const v = METHODS.includes(via) ? via : t.billing.swap ? "card" : t.billing.method;
  if (METHODS.includes(v)) t.billing.claimedVia = v;
  save(tenants);
  return true;
}
/** מי הגיע ל-80% מגבול השימוש או לגבול עצמו ועוד לא קיבל על זה הודעה. */
export function usageDue(now = Date.now()) {
  const out = [];
  for (const t of tenants) {
    const s = billingState(t, now);
    if (!s || t.test || t.approved === false || !(s.open || s.state === "cap")) continue;
    const level = s.state === "cap" ? 100 : s.used >= s.limit * 0.8 ? 80 : 0;
    if (level > (t.billing.warned || 0)) out.push({ t, level, s });
  }
  return out;
}
export function markWarned(id, level) {
  const b = getTenant(id)?.billing;
  if (b) { b.warned = level; save(tenants); }
}

export function approveTenant(id) {
  const t = getTenant(id);
  if (!t) return null;
  t.approved = true;
  t.approvedAt = new Date().toISOString();
  save(tenants);
  return publicTenant(t);
}

/** כבר יש חיבור עם הטלפון הזה? (מונע הרשמה כפולה) */
export const findByPhone = (phone) => { const d = normPhone(phone); return d ? tenants.find(t => t.ownerNumber === d) || null : null; };

/** פרטי החשבון במערכת הלידים (כולל סיסמה — מוצגת רק לבעל/ת החיבור). */
export function setB2B(id, info) {
  const t = getTenant(id);
  if (!t) return null;
  t.b2b = info; save(tenants);
  return t.b2b;
}

export function resetCode(id) {
  const t = getTenant(id);
  if (!t) return null;
  const code = newCode();
  t.codeHash = hashCode(code);
  save(tenants);
  return code;
}

export function removeTenant(id) {
  tenants = tenants.filter(t => t.id !== id);
  save(tenants);
  try { fs.rmSync(path.join(DATA_DIR, "tenants", id), { recursive: true, force: true }); } catch { /* ignore */ }
}

/** מוצא את החיבור שהקוד שייך לו (לכניסה עם קוד בלבד). */
export function findByCode(code, id) {
  const pool = id ? tenants.filter(t => t.id === id) : tenants;
  return pool.find(t => checkCode(code, t.codeHash)) || null;
}

/** בפעם הראשונה: יוצרים את החיבור של קטי, כדי שהמערכת לא תיפתח ריקה. */
export function ensureDefaultTenant() {
  if (tenants.length) return null;
  return createTenant({ name: "קטי שגב · CURE MINDSET", ownerNumber: process.env.OWNER_NUMBER || "972543032349", adminOwned: true, kind: "curemindset" });
}
