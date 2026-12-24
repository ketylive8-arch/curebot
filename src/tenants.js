// ============================================================
//  רשימת החיבורים (משתמשים) — כל חיבור = מספר וואטסאפ אחד + קוד גישה משלו.
//  נשמר בדיסק הקבוע (DATA_DIR/tenants.json). קודי הגישה נשמרים רק כ-hash
//  (scrypt), כך שגם מי שרואה את הקובץ לא יכול לשחזר אותם.
// ============================================================
import { newBilling, PAID_DAYS, refundOf } from "./billing.js";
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
  const { codeHash, hubspot, crm, b2b, ...rest } = t;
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
export const getTenant = (id) => tenants.find(t => t.id === id) || null;
export const authDirOf = (id) => path.join(DATA_DIR, "tenants", id, "auth");

/**
 * adminOwned=true: החיבור של קטי עצמה — היא רואה את הפניות שלו.
 * adminOwned=false (ברירת מחדל): חיבור של מישהו אחר — קטי רואה רק סטטוס ומספרים, אף פעם לא תוכן.
 */
export function createTenant({ name, ownerNumber, adminOwned = false, kind, pending = false, contactName = "", email = "", about = "", plan = null, target = null }) {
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
    t.contact = { name: String(contactName || "").trim().slice(0, 60), email: String(email || "").trim().slice(0, 120) };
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

export function startBilling(id) {
  const t = getTenant(id);
  if (t && !t.billing) { t.billing = newBilling(); save(tenants); }
}
export function markReminded(id) {
  const t = getTenant(id);
  if (t?.billing) { t.billing.reminded = Date.now(); save(tenants); }
}
export function addReply(id) {
  const t = getTenant(id);
  if (t?.billing) { t.billing.used++; save(tenants); }
}
/** קטי אישרה שהתשלום נכנס: 30 יום נוספים והמונה מתאפס. */
export function markPaid(id) {
  const t = getTenant(id);
  if (!t?.billing || (t.billing.subscriptionId && !t.billing.canceled)) return null; // הוראת קבע מתחדשת לבד
  const from = t.billing.canceled ? 0 : t.billing.paidUntil; // אחרי ביטול הימים שהוחזרו לא נספרים שוב
  delete t.billing.canceled;
  delete t.billing.claimedAt;
  delete t.billing.subscriptionId;
  delete t.billing.pastDue;
  t.billing.paidUntil = Math.max(from, Date.now()) + PAID_DAYS * 24 * 3600 * 1000;
  t.billing.used = 0;
  if (t.plan) { t.plan.trial = false; t.plan.paid = t.plan.price; }
  save(tenants);
  return publicTenant(t);
}

/** ביטול מיידי: הבוט מפסיק לענות, וההחזר היחסי נרשם כדי שקטי תבצע אותו בחברת הסליקה. */
export function cancelBilling(id) {
  const t = getTenant(id);
  if (!t?.billing || t.billing.canceled) return null;
  if (t.billing.pastDue) t.billing.paidUntil = Math.min(t.billing.paidUntil, Date.now()); // החודש הזה לא שולם
  const { days, amount } = refundOf(t);
  const wasPaid = t.billing.paidUntil > 0;
  t.billing.canceled = { at: Date.now(), days, refund: amount, ...(t.billing.subscriptionId && { sub: t.billing.subscriptionId }) };
  delete t.billing.pastDue;
  t.billing.orders?.forEach(o => { delete o.url; });
  save(tenants);
  return { days, amount, wasPaid, claimed: !!t.billing.claimedAt };
}
const billingEdit = (id, fn) => { const b = getTenant(id)?.billing; if (b) { fn(b); save(tenants); } };
const see = (b, payment) => { b.payments = [...(b.payments || []), String(payment)].slice(-40); };
export const seenPayment = (id, payment) => billingEdit(id, b => see(b, payment));
export const addOrder = (id, order) => billingEdit(id, b => { b.orders = [...(b.orders || []), order].slice(-5); });
export const detachSubscription = (id) => billingEdit(id, b => { delete b.subscriptionId; });
export const setSubscription = (id, sub) => billingEdit(id, b => { b.subscriptionId = sub; b.subs = [...new Set([...(b.subs || []), sub])].slice(-10); });
/** תשלום שאומת מול חברת הסליקה. first: תשלום מדף התשלום; אחרת חידוש של הוראת הקבע sub. */
export function autoPaid(id, { payment, first, sub, start, end }) {
  const t = getTenant(id), b = t.billing;
  see(b, payment);
  const bad = first ? (b.subscriptionId && !b.canceled && "second") : ((b.canceled || b.subscriptionId !== sub) && "not_current");
  if (!bad) {
    Object.assign(b, { periodStart: start, paidUntil: end, used: 0 });
    if (first) b.subscriptionId = "pending"; // הוראת הקבע לחודש הבא נפתחת מיד אחר כך
    b.orders?.forEach(o => { delete o.url; });
    delete b.canceled; delete b.pastDue; delete b.claimedAt;
    if (t.plan) { t.plan.trial = false; t.plan.paid = t.plan.price; }
  }
  save(tenants);
  return bad || "active";
}
export function autoFailed(id, { payment, sub }) {
  const b = getTenant(id).billing;
  see(b, payment);
  const hit = !b.canceled && b.subscriptionId === sub;
  if (hit) b.pastDue = true;
  save(tenants);
  return hit;
}
/** הוראת הקבע נסגרה בחברת הסליקה עצמה. */
export function autoEnded(id) {
  const b = getTenant(id)?.billing;
  if (!b || b.canceled) return false;
  b.canceled = { at: Date.now(), days: 0, refund: 0, sub: b.subscriptionId };
  save(tenants);
  return true;
}
export function markRefunded(id) {
  const b = getTenant(id)?.billing;
  if (!b?.canceled) return false;
  b.canceled.refunded = true; save(tenants);
  return true;
}
/** הלקוח לחץ "שילמתי". מחזיר false אם כבר דיווח בשעה האחרונה. לא מפעיל את המנוי. */
export function claimPaid(id, now = Date.now()) {
  const t = getTenant(id);
  if (!t?.billing || now - (t.billing.claimedAt || 0) < 3600 * 1000) return false;
  t.billing.claimedAt = now;
  save(tenants);
  return true;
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
