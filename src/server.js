// ============================================================
//  CureBot — מערכת חיבורי וואטסאפ (מרובת משתמשים), בסגנון Base44.
//  קטי (מנהלת) רואה ומנהלת את כל החיבורים; כל משתמש/ת נכנס/ת בקישור + קוד
//  ורואה רק את החיבור שלו/ה. כל חיבור = מספר וואטסאפ אחד בסריקת QR.
// ============================================================
import express from "express";
import { page } from "./ui.js";
import { identify, login, setSession, clearSession, loginAllowed, loginFailed, loginOk, requireAdmin, requireTenantAccess, securityHeaders } from "./auth.js";
import { listTenants, getTenant, createTenant, updateTenant, resetCode, removeTenant, publicTenant, ensureDefaultTenant, setHubspot, setCrm, isApproved, approveTenant, startBilling, markPaid, cancelBilling, claimPaid, stripePaid, stripeFailed, stripeEnded, markRefunded, markReminded, findByPhone, setB2B } from "./tenants.js";
import { PLANS, TRIAL, planOf } from "./plans.js";
import { provisionB2B, B2B_URL } from "./b2b.js";
import { verifyToken } from "./hubspot.js";
import { verifyCrm, CRM_PROVIDERS } from "./crm.js";
import { BOT_PLAN, SINGLE_PLAN, billingState, refundOf, PRICE_GROSS, PAYMENT_URL, reminderDue, reminderText } from "./billing.js";
import { stripeOn, verify, parseEvent, checkoutUrl, stopSubscription, refundInvoice } from "./stripe.js";
import { landing, privacy } from "./landing.js";
import { startSession, getSession, dropSession } from "./session.js";
import { aiState, diagnoseOpenAI, createBrain } from "./brain.js";
import { diagnoseClaude } from "./claude.js";
import { sanitizeProfile } from "./business.js";
import { generateDraft } from "./generate.js";
import crypto from "node:crypto";
import { notifyOwner, ownerJid } from "./notify.js";
import { startWatchdog } from "./watchdog.js";
import { startJanitor } from "./janitor.js";
import { T, startTaskScheduler, boardPage } from "./taskRuntime.js";
import { waitingAlert, boardToken, STATUS, ilAt } from "./tasks.js";
import { DATA_DIR } from "./tenants.js";
import { parseCatchup, catchupDoneFile } from "./catchup.js";
import fs from "node:fs";

/** הודעת המשך חד-פעמית בשעה שנקבעה (CATCHUP="<id>|<ISO>|<days>"). אחרי ריסטארט — לא נשלחת פעמיים. */
function scheduleCatchup() {
  const cu = parseCatchup();
  if (!cu) return;
  const done = catchupDoneFile(cu.id, cu.at);
  if (fs.existsSync(done)) return console.log(`[catchup] כבר נשלח (${new Date(cu.at).toISOString()})`);
  const wait = cu.at - Date.now();
  if (wait < -2 * 3600 * 1000) return console.log("[catchup] הזמן עבר ביותר משעתיים — לא נשלח");
  console.log(`[catchup] הודעות המשך לחיבור ${cu.id} יישלחו בעוד ${Math.max(0, Math.round(wait / 60000))} דקות (${cu.days} ימים אחרונים)`);
  setTimeout(async () => {
    try { fs.writeFileSync(done, new Date().toISOString()); } catch { /* ignore */ }
    const s = getSession(cu.id);
    if (!s) return console.log("[catchup] החיבור לא נמצא");
    await s.runCatchup(cu.days).catch(e => console.error("[catchup]", e.message));
  }, Math.max(5000, wait)).unref?.();
}

// יציבות: שגיאה בודדת של Baileys/הצפנה לא מפילה את כל השרת.
process.on("uncaughtException", (e) => console.error("[server] uncaughtException:", e?.message || e));
process.on("unhandledRejection", (e) => console.error("[server] unhandledRejection:", e?.message || e));

// השתקת רעש ענק של libsignal שמעמיס על מכונה של 512MB.
const _log = console.log.bind(console);
console.log = (...a) => {
  const f = typeof a[0] === "string" ? a[0] : "";
  if (/^(Closing session|Opening session|SessionEntry|\s*(baseKey|remoteIdentityKey|ephemeralKeyPair|rootKey|chainKey|_chains|currentRatchet|indexInfo|pendingPreKey|registrationId|previousCounter)\b)/.test(f) || /<Buffer /.test(f)) return;
  _log(...a);
};

const PORT = process.env.PORT || 3000;
// כל חיבור צורך זיכרון, לכן התקרה נגזרת מזיכרון השרת: 512MB ≈ עד 6, ‏2GB ≈ עד 60. שדרוג השרת מעלה אותה לבד.
const memLimit = (() => { try { return Number(fs.readFileSync("/sys/fs/cgroup/memory.max", "utf8")) || 0; } catch { return 0; } })();
const MAX_TENANTS = Number(process.env.MAX_TENANTS || (memLimit >= 1.9e9 ? 60 : 6));
const ID_RE = /^[a-f0-9]{10}$/;

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
// לפני express.json: החתימה של Stripe מחושבת על הגוף המקורי.
app.post("/hooks/stripe", express.raw({ type: () => true, limit: "512kb" }), (req, res) => {
  if (!stripeOn() || !verify(req.body, req.headers["stripe-signature"], process.env.STRIPE_WEBHOOK_SECRET)) return res.status(403).json({ error: "אסור" });
  let ev; try { ev = JSON.parse(req.body); } catch { return res.status(400).json({ error: "בקשה לא תקינה" }); }
  const e = parseEvent(ev);
  if (e) onStripe(e);
  res.json({ received: true });
});
app.use(express.json({ limit: "32kb" }));
app.use(securityHeaders);
app.use(identify);

const baseUrl = (req) => `${req.protocol}://${req.get("host")}`;
const ipOf = (req) => req.ip || req.socket?.remoteAddress || "?";

// הגנת CSRF: כל פעולה שמשנה משהו חייבת להגיע כ-JSON מהדף עצמו.
app.use("/api", (req, res, next) => {
  if (req.method === "GET") return next();
  if (!req.is("application/json")) return res.status(415).json({ error: "בקשה לא תקינה" });
  next();
});

function sendPage(req, res, tenantHint = "", mode = "") {
  res.set("Cache-Control", "no-store");
  res.type("html").send(page({ nonce: res.locals.nonce, tenantHint: ID_RE.test(tenantHint) ? tenantHint : "", mode }));
}

// חשבון שנרשם לבד ועוד לא אושר: אין חיבור לוואטסאפ ואין שימוש ב-Claude (עולה כסף) עד האישור.
const requireApproved = (req, res, next) => {
  const t = getTenant(req.params.id);
  if (t && !isApproved(t)) return res.status(403).json({ error: "החשבון ממתין לאישור. ברגע שיאושר אפשר יהיה לחבר את הוואטסאפ ולבדוק תשובות." });
  next();
};
const approvedCount = () => listTenants().filter(t => t.approved !== false).length;

// ── דפים ──
// בלי פרטים מזהים: כמה חיבורים מחוברים מתוך כמה (לבדיקה מבחוץ שהכל עובד).
app.get("/health", (_req, res) => {
  const all = listTenants().map(t => getSession(t.id)?.state.status || "stopped");
  res.json({ ok: true, connected: all.filter(x => x === "connected").length, total: all.length });
});

app.get("/", (req, res) => {
  // תאימות לקישור הישן (?key=...) — נכנסים ומנקים את הקוד מהכתובת.
  if (req.query.key) {
    const who = loginAllowed(ipOf(req)) ? login(req.query.key) : null;
    if (who?.role === "admin") { loginOk(ipOf(req)); setSession(res, who); return res.redirect(302, "/"); }
    loginFailed(ipOf(req));
  }
  sendPage(req, res);
});

// קישור הרשמה אחד לכל עסק: נרשמים, ממלאים את פרטי העסק, וקטי מאשרת.
app.get("/join", (req, res) => sendPage(req, res, "", "join"));

// דף נחיתה ציבורי ומדיניות פרטיות.
const sendHtml = (res, html) => { res.set("Cache-Control", "no-store"); res.type("html").send(html); };
app.get("/start", (_req, res) => sendHtml(res, landing({ nonce: res.locals.nonce })));
app.get("/privacy", (_req, res) => sendHtml(res, privacy({ nonce: res.locals.nonce })));

app.get("/u/:id", (req, res) => {
  const id = String(req.params.id);
  // קישור כניסה ישיר: /u/<id>?c=<קוד> — נכנסים ומנקים את הקוד מהכתובת.
  if (req.query.c && ID_RE.test(id)) {
    const who = loginAllowed(ipOf(req)) ? login(req.query.c, id) : null;
    if (who) { loginOk(ipOf(req)); setSession(res, who); return res.redirect(302, "/"); }
    loginFailed(ipOf(req));
  }
  sendPage(req, res, id);
});

// ── כניסה ──
app.post("/api/login", (req, res) => {
  const ip = ipOf(req);
  if (!loginAllowed(ip)) return res.status(429).json({ error: "יותר מדי ניסיונות. נסי שוב בעוד 15 דקות." });
  const tenantId = ID_RE.test(String(req.body?.tenantId || "")) ? req.body.tenantId : undefined;
  const who = login(req.body?.code, tenantId);
  if (!who) { loginFailed(ip); return res.status(401).json({ error: "הקוד לא נכון. נסי שוב." }); }
  loginOk(ip);
  setSession(res, who);
  res.json({ ok: true, role: who.role });
});
/** הודעה לקטי: ממספר אחר שמחובר, ואם רק המספר שלה מחובר — לצ'אט "אני" שלה. */
async function tellKety(text) {
  try { await notifyOwner({ text, voice: false }); return; } catch { /* ננסה מהמספר שלה */ }
  const s = listTenants().map(t => getSession(t.id)).find(x => x?.sock && x.state.status === "connected");
  if (!s) return console.error("[signup] אין חיבור מחובר לשליחת התראה");
  try { await s.send(ownerJid(), { text }); } catch (e) { console.error("[signup] התראה לקטי נכשלה:", e.message); }
}

// הרשמה עצמית: מגבלה של 3 הרשמות לשעה לכל כתובת IP, ועד 20 חשבונות שממתינים לאישור בבת אחת.
const signups = new Map();
const MAX_PENDING = Number(process.env.MAX_PENDING || 100);
app.post("/api/signup", async (req, res) => {
  const ip = ipOf(req), now = Date.now();
  const rec = signups.get(ip);
  if (rec && now < rec.until && rec.n >= 3) return res.status(429).json({ error: "נרשמו כבר כמה חשבונות מהמכשיר הזה. נסו שוב בעוד שעה." });
  const b = req.body || {};
  if (b.website) return res.json({ ok: true }); // שדה מלכודת לרובוטים — מתעלמים בשקט
  const name = String(b.business || "").trim(), contactName = String(b.name || "").trim();
  const digits = String(b.phone || "").replace(/\D/g, "");
  const email = String(b.email || "").trim();
  if (name.length < 2) return res.status(400).json({ error: "כתבו את שם העסק" });
  if (contactName.length < 2) return res.status(400).json({ error: "כתבו את השם שלכם" });
  if (!/^(0\d{8,9}|972\d{8,9})$/.test(digits)) return res.status(400).json({ error: "מספר הוואטסאפ לא נראה תקין" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: email ? "כתובת המייל לא נראית תקינה" : "כתבו מייל — אליו נפתח את מערכת הלידים" });
  const plan = planOf(String(b.plan || ""));
  if (!plan) return res.status(400).json({ error: "בחרו מסלול" });
  const sectors = String(b.sectors || "").split(/[,،\n]+/).map(x => x.trim()).filter(Boolean);
  if (!sectors.length && plan.id !== BOT_PLAN.id) return res.status(400).json({ error: "כתבו מאיזה תחום אתם רוצים לקוחות" });
  const regions = String(b.regions || "").trim();
  const businessType = String(b.businessType || "").trim();
  if (businessType.length < 2) return res.status(400).json({ error: "כתבו מה התחום של העסק שלכם" });
  if (b.terms !== true) return res.status(400).json({ error: "צריך לאשר את תנאי השימוש" });
  if (findByPhone(digits)) return res.status(409).json({ error: "המספר הזה כבר רשום. אפשר להיכנס עם הקוד שקיבלתם." });
  if (listTenants().filter(t => t.approved === false).length >= MAX_PENDING) return res.status(503).json({ error: "ההרשמה סגורה זמנית. נסו שוב מחר." });
  signups.set(ip, rec && now < rec.until ? { ...rec, n: rec.n + 1 } : { n: 1, until: now + 3600 * 1000 });
  const { tenant, code } = createTenant({ name, ownerNumber: digits, kind: "business", pending: true, contactName, email, about: String(b.about || ""), plan, target: plan.id === BOT_PLAN.id ? null : { sectors, regions, businessType } });
  if (plan.id === BOT_PLAN.id) updateTenant(tenant.id, { profile: { businessType } });
  setSession(res, { role: "tenant", t: tenant.id });
  console.log(`[signup] נרשם עסק חדש (${tenant.id}) — ממתין לאישור`);
  tellKety(`CureBot: עסק חדש נרשם וממתין לאישור שלך: ${name} (מסלול ${plan.name}).\nלאישור: ${baseUrl(req)}/#/c/${tenant.id}`);
  const link = `${baseUrl(req)}/u/${tenant.id}`;
  res.json({ tenant, code, link, directLink: `${link}?c=${code}` });
});

app.get("/api/plans", (_req, res) => res.json(SINGLE_PLAN ? { plans: [BOT_PLAN], trial: false } : { plans: PLANS, trial: TRIAL }));

app.post("/api/logout", (_req, res) => { clearSession(res); res.json({ ok: true }); });

app.get("/api/me", (req, res) => {
  const w = req.who;
  if (!w) return res.status(401).json({ error: "לא מחובר/ת" });
  if (w.role === "tenant" && !getTenant(w.t)) { clearSession(res); return res.status(401).json({ error: "החיבור נמחק" }); }
  res.json({ role: w.role, t: w.t || null, ai: aiState() });
});

// ── חיבורים ──
const statusOf = (id) => {
  const s = getSession(id);
  return s ? s.view() : { status: "stopped" };
};

app.get("/api/tenants", requireAdmin, (_req, res) => {
  res.json({ tenants: listTenants().map(t => { const s = statusOf(t.id); return { ...t, status: { status: s.status, me: s.me || null } }; }) });
});

app.post("/api/tenants", requireAdmin, (req, res) => {
  if (approvedCount() >= MAX_TENANTS) return res.status(400).json({ error: `אפשר עד ${MAX_TENANTS} חיבורים בשרת הנוכחי.` });
  const { tenant, code } = createTenant({ name: req.body?.name, ownerNumber: req.body?.ownerNumber, adminOwned: req.body?.mine === true, kind: req.body?.kind === "curemindset" ? "curemindset" : "business" });
  startSession(tenant.id).catch(e => console.error(`[${tenant.id}] start:`, e.message));
  const link = `${baseUrl(req)}/u/${tenant.id}`;
  res.json({ tenant, code, link, directLink: `${link}?c=${code}` });
});

app.post("/api/tenants/:id/approve", requireAdmin, async (req, res) => {
  const t = getTenant(req.params.id);
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  if (isApproved(t)) return res.json({ tenant: publicTenant(t) });
  if (approvedCount() >= MAX_TENANTS) return res.status(400).json({ error: `אפשר עד ${MAX_TENANTS} חיבורים פעילים בשרת הנוכחי.` });
  approveTenant(t.id);
  if (t.plan?.id === BOT_PLAN.id) startBilling(t.id);
  startSession(t.id).catch(e => console.error(`[${t.id}] start:`, e.message));
  console.log(`[signup] החשבון ${t.id} אושר`);
  await openLeadsAccount(t);
  res.json({ tenant: publicTenant(getTenant(t.id)) });
});

// פתיחת חשבון במערכת הלידים לעסק שאושר (פעם אחת; אפשר לנסות שוב אם נכשל).
async function openLeadsAccount(t) {
  if (!t.plan || t.plan.id === BOT_PLAN.id || !t.contact?.email || (t.b2b && !t.b2b.error)) return;
  try {
    const info = await provisionB2B({ name: t.contact.name || t.name, email: t.contact.email, businessName: t.name, businessType: t.target?.businessType || t.name, sectors: t.target?.sectors || [], regions: t.target?.regions || "", planName: t.plan.name, leads: t.plan.leads });
    setB2B(t.id, { ...info, error: "" });
    console.log(`[b2b] נפתח חשבון במערכת הלידים לחיבור ${t.id}`);
  } catch (e) {
    setB2B(t.id, { email: t.contact.email, error: e.message, at: new Date().toISOString() });
    console.error(`[b2b] פתיחת חשבון לחיבור ${t.id} נכשלה:`, e.message);
  }
}
// תזכורת ביום השלישי לניסיון, מהמספר של קטי.
async function sendTrialReminders() {
  for (const t of listTenants().filter(x => reminderDue(x))) {
    const s = listTenants().filter(x => x.adminOwned).map(x => getSession(x.id)).find(x => x?.sock && x.state.status === "connected");
    if (!s) return console.error("[billing] אין מספר מחובר לשליחת תזכורת");
    try {
      await s.send(`${t.ownerNumber}@s.whatsapp.net`, { text: reminderText(t, stripeOn() ? `לתשלום נכנסים לאזור הלקוח: ${process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || ""}/u/${t.id}` : undefined) });
      markReminded(t.id);
      tellKety(`תזכורת נשלחה: ${t.name}. הניסיון מסתיים מחר.`);
    } catch (e) { console.error(`[billing] תזכורת ל-${t.id} נכשלה:`, e.message); }
  }
}
setInterval(() => sendTrialReminders().catch(e => console.error("[billing]", e.message)), 30 * 60 * 1000).unref();

// קטי מסמנת שהתשלום של העסק נכנס.
app.post("/api/tenants/:id/paid", requireAdmin, (req, res) => {
  const tenant = markPaid(req.params.id);
  if (!tenant) return res.status(400).json({ error: "לחיבור הזה אין מנוי" });
  res.json({ tenant });
});
app.post("/api/tenants/:id/leads-account", requireAdmin, async (req, res) => {
  const t = getTenant(req.params.id);
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  if (!isApproved(t)) return res.status(400).json({ error: "קודם מאשרים את החשבון" });
  await openLeadsAccount(t);
  res.json({ tenant: publicTenant(getTenant(t.id)) });
});

app.get("/api/billing/:id", requireTenantAccess, (req, res) => {
  const t = getTenant(req.params.id);
  res.json({ billing: billingState(t), payUrl: PAYMENT_URL, stripe: stripeOn(), gross: PRICE_GROSS, refund: refundOf(t), claimed: !!t?.billing?.claimedAt });
});
// אירועים מ-Stripe. כסף שנכנס ולא הפעיל מנוי תמיד מגיע לקטי.
function onStripe(e) {
  const t = getTenant(e.tenant), who = t ? t.name : `לא מזוהה (${e.tenant || "בלי מזהה"})`;
  if (e.kind === "paid") {
    const r = e.ok ? stripePaid(e.tenant, e) : "wrong_sum";
    if (r === "duplicate") return;
    console.log(`[stripe] ${e.invoice} ${e.tenant}: ${r}`);
    const why = { unknown: "הלקוח לא נמצא בבוט", after_cancel: "המנוי כבר בוטל", second_subscription: "ללקוח כבר יש מנוי אחר", wrong_sum: "הסכום לא תואם למחיר" }[r];
    tellKety(why ? `תשלום ב-Stripe שדורש בדיקה: ${who}, ${e.sum}. ${why}. חשבונית ${e.invoice}.` : `תשלום נכנס ב-Stripe: ${who}, ${e.sum}. המנוי פעיל.`);
  } else if (e.kind === "failed") { if (stripeFailed(e.tenant, e.sub, e.url)) tellKety(`החיוב החודשי של ${who} לא עבר. הבוט שלו הפסיק לענות עד לתשלום.`); }
  else if (!canceling.has(e.tenant) && stripeEnded(e.tenant, e.sub)) tellKety(`המנוי של ${who} נסגר ב-Stripe. הבוט שלו הפסיק לענות.`);
}
const canceling = new Set(); // בזמן ביטול מהאזור האישי, אירוע הסגירה מ-Stripe לא מקדים את חישוב ההחזר
app.post("/api/billing/:id/checkout", requireTenantAccess, requireApproved, async (req, res) => {
  const t = getTenant(req.params.id);
  if (!stripeOn() || !t?.billing) return res.status(400).json({ error: "התשלום המקוון עוד לא פעיל" });
  if (canceling.has(t.id)) return res.status(409).json({ error: "הביטול בטיפול. נסו שוב בעוד רגע." });
  const b = t.billing;
  if (b.subscriptionId && !b.canceled) { // לא פותחים מנוי שני: משלימים את החיוב שנכשל
    return b.pastDue?.url ? res.json({ url: b.pastDue.url }) : res.status(409).json({ error: "כבר יש לכם מנוי" });
  }
  try { res.json({ url: await checkoutUrl(t, baseUrl(req)) }); }
  catch (e) { console.error("[stripe] checkout:", e.message); res.status(502).json({ error: "לא הצלחנו לפתוח את דף התשלום. נסו שוב." }); }
});
app.post("/api/billing/:id/cancel", requireTenantAccess, async (req, res) => {
  const b = getTenant(req.params.id)?.billing;
  if (b?.subscriptionId && !b.canceled) return cancelStripe(req.params.id, res);
  const r = cancelBilling(req.params.id);
  if (!r) return res.status(400).json({ error: "אין מנוי פעיל לביטול" });
  const t = getTenant(req.params.id);
  tellKety(`ביטול מנוי: ${t.name} (${t.ownerNumber}).\n` + (r.wasPaid ? `לבטל את החיוב החוזר בחברת הסליקה, ולהחזיר ${r.amount.toFixed(2)} ₪ (${r.days} ימים שנותרו).` : "הביטול היה בלי תשלום, אין מה להחזיר."));
  res.json({ ok: true, refund: r });
});
async function cancelStripe(id, res) {
  if (canceling.has(id)) return res.status(409).json({ error: "הביטול כבר בטיפול" });
  canceling.add(id);
  try {
    const t = getTenant(id), invoice = t.billing.lastInvoice, pastDue = !!t.billing.pastDue;
    try { await stopSubscription(t.billing.subscriptionId); }
    catch (e) { console.error("[stripe] cancel:", e.message); return res.status(502).json({ error: "הביטול לא הושלם והמנוי עדיין פעיל. נסו שוב." }); }
    if (pastDue) t.billing.paidUntil = Math.min(t.billing.paidUntil, Date.now());
    const r = cancelBilling(id);
    let refunded = !r.amount;
    if (r.amount) {
      try { await refundInvoice(invoice, r.amount); markRefunded(id); refunded = true; }
      catch (e) { console.error("[stripe] refund:", e.message); }
    }
    tellKety(`ביטול מנוי: ${t.name} (${t.ownerNumber}). ` + (!r.amount ? "אין מה להחזיר." : refunded ? `הוחזרו לכרטיס ${r.amount.toFixed(2)} ₪.` : `ההחזר האוטומטי נכשל. להחזיר ידנית ב-Stripe ${r.amount.toFixed(2)} ₪, חשבונית ${invoice}.`));
    res.json({ ok: true, refund: { ...r, refunded } });
  } finally { canceling.delete(id); }
}
app.post("/api/billing/:id/claim", requireTenantAccess, (req, res) => {
  if (!getTenant(req.params.id)?.billing) return res.status(400).json({ error: "לחיבור הזה אין מנוי" });
  if (claimPaid(req.params.id)) {
    const t = getTenant(req.params.id);
    tellKety(`${t.name} (${t.ownerNumber}) מדווח ששילם. לבדוק בחברת הסליקה, ואז ללחוץ "שילמה":\n${baseUrl(req)}/#/c/${t.id}`);
  }
  res.json({ ok: true });
});
app.get("/api/tenants/:id", requireTenantAccess, (req, res) => {
  const t = getTenant(req.params.id);
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  const full = statusOf(t.id);
  // פרטיות: על חיבור של מישהו אחר, המנהלת מקבלת רק סטטוס ומונים — בלי תוכן הודעות ובלי מספרי פונים.
  const isPrivateForViewer = req.who.role === "admin" && !t.adminOwned;
  const status = isPrivateForViewer
    ? { status: full.status, me: full.me || null, lastEvent: full.lastEvent, qrDataUrl: full.qrDataUrl, pairingCode: full.pairingCode, handled: full.handled || 0, activeChats: full.activeChats || 0 }
    : full;
  const leads = (!isPrivateForViewer && t.b2b && !t.b2b.error) ? { url: B2B_URL, email: t.b2b.email, password: t.b2b.password } : null;
  res.json({ tenant: publicTenant(t), status, private: isPrivateForViewer, ai: aiState(), leads });
});

app.patch("/api/tenants/:id", requireTenantAccess, (req, res) => {
  const t = updateTenant(req.params.id, { ...(req.body || {}) }, { byAdmin: req.who.role === "admin" });
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  res.json({ tenant: t });
});

app.post("/api/tenants/:id/disconnect", requireTenantAccess, requireApproved, async (req, res) => {
  if (!getTenant(req.params.id)) return res.status(404).json({ error: "החיבור לא נמצא" });
  const s = getSession(req.params.id) || await startSession(req.params.id);
  s.disconnect().catch(e => console.error(`[${req.params.id}] disconnect:`, e.message));
  res.json({ ok: true });
});

app.post("/api/tenants/:id/pair", requireTenantAccess, requireApproved, async (req, res) => {
  const s = getSession(req.params.id);
  if (!s) return res.status(404).json({ error: "החיבור לא נמצא" });
  try { res.json({ code: await s.pairingCode(req.body?.phone) }); }
  catch (e) { res.status(400).json({ error: e.message || "לא הצלחתי ליצור קוד, נסי שוב" }); }
});

// "החזר את הבוט לשיחה" — אחרי שיצא ממנה (ענית בעצמך) או נעצר (הצפה).
app.post("/api/tenants/:id/resume", requireTenantAccess, (req, res) => {
  const s = getSession(req.params.id);
  const key = String(req.body?.key || "");
  if (!s || !/^[\w.:-]+@(s\.whatsapp\.net|lid)$/.test(key)) return res.status(400).json({ error: "שיחה לא תקינה" });
  s.resumeChat(key);
  res.json({ ok: true });
});

// "צור לי שאלות ותשובות": מתוך תיאור העסק (טיוטה — לא נשמרת עד שלוחצים שמירה).
app.post("/api/tenants/:id/generate", requireTenantAccess, requireApproved, async (req, res) => {
  const t = getTenant(req.params.id);
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  const p = sanitizeProfile(req.body?.profile || {}, t.profile);
  if (!(p.about || "").trim() && !(p.businessType || "").trim()) {
    return res.status(400).json({ error: "קודם כתבי במשפט-שניים מה העסק עושה (או את סוג העסק)" });
  }
  res.json(await generateDraft(p));
});

// "בדיקת תשובה": מקלידים הודעה כמו לקוח/ה ורואים מה הבוט יענה — בלי לשלוח בוואטסאפ.
// אפשר לבדוק גם טיוטה של פרופיל לפני שמירה. כל בדיקה מתחילה שיחה חדשה ולא נשמרת.
const previewChats = new Map();
app.post("/api/tenants/:id/preview", requireTenantAccess, requireApproved, async (req, res) => {
  const t = getTenant(req.params.id);
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  const text = String(req.body?.text || "").trim().slice(0, 1000);
  if (!text) return res.status(400).json({ error: "כתבי הודעה לבדיקה" });
  const profile = req.body?.profile ? sanitizeProfile(req.body.profile, t.profile) : t.profile;
  const key = `${t.id}:${req.who.role}`;
  if (req.body?.reset || !previewChats.has(key)) {
    const holder = { p: profile };
    previewChats.set(key, { holder, brain: createBrain(() => holder.p) });
  }
  const pv = previewChats.get(key);
  pv.holder.p = profile; // תמיד לפי הטיוטה הנוכחית
  const out = await pv.brain.think("preview", text);
  res.json({ reply: out.reply, human: !!out.human, alert: !!out.alert, unanswered: !!out.unanswered, mode: aiState().mode });
});

// HubSpot: כל עסק מחבר את החשבון שלו. מנהלת המערכת לא מחברת CRM לחיבור פרטי של מישהו אחר.
app.post("/api/tenants/:id/hubspot", requireTenantAccess, async (req, res) => {
  const t = getTenant(req.params.id);
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  if (req.who.role === "admin" && !t.adminOwned) return res.status(403).json({ error: "רק בעל/ת החיבור יכול/ה לחבר את ה-HubSpot שלו/ה" });
  const token = String(req.body?.token || "").trim();
  const v = await verifyToken(token);
  if (!v.ok) return res.status(400).json({ error: v.error });
  res.json({ tenant: setHubspot(t.id, token) });
});
app.delete("/api/tenants/:id/hubspot", requireTenantAccess, (req, res) => {
  const t = getTenant(req.params.id);
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  if (req.who.role === "admin" && !t.adminOwned) return res.status(403).json({ error: "רק בעל/ת החיבור יכול/ה לנתק" });
  res.json({ tenant: setHubspot(t.id, null) });
});

// CRM נוסף (Pipedrive / monday / Fireberry / Webhook): בודקים שהחיבור עובד (קריאה) ורק אז שומרים.
app.post("/api/tenants/:id/crm", requireTenantAccess, async (req, res) => {
  const t = getTenant(req.params.id);
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  if (req.who.role === "admin" && !t.adminOwned) return res.status(403).json({ error: "רק בעל/ת החיבור יכול/ה לחבר את ה-CRM שלו/ה" });
  const provider = String(req.body?.provider || "");
  if (!CRM_PROVIDERS[provider]) return res.status(400).json({ error: "בחרי מערכת CRM" });
  const cfg = { provider };
  for (const k of CRM_PROVIDERS[provider].fields) cfg[k] = String(req.body?.[k] || "").trim().slice(0, 500);
  if (cfg.token) cfg.token = cfg.token.replace(/\s/g, "");
  const v = await verifyCrm(cfg);
  if (!v.ok) return res.status(400).json({ error: v.error });
  if (v.extra?.phoneCol) cfg.phoneCol = v.extra.phoneCol;
  if (v.extra?.account) cfg.account = String(v.extra.account).slice(0, 80);
  res.json({ tenant: setCrm(t.id, cfg) });
});
app.delete("/api/tenants/:id/crm", requireTenantAccess, (req, res) => {
  const t = getTenant(req.params.id);
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  if (req.who.role === "admin" && !t.adminOwned) return res.status(403).json({ error: "רק בעל/ת החיבור יכול/ה לנתק" });
  res.json({ tenant: setCrm(t.id, null) });
});

app.post("/api/tenants/:id/reset-code", requireAdmin, (req, res) => {
  const t = getTenant(req.params.id);
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  const code = resetCode(t.id);
  const link = `${baseUrl(req)}/u/${t.id}`;
  res.json({ code, link, directLink: `${link}?c=${code}` });
});

app.delete("/api/tenants/:id", requireAdmin, async (req, res) => {
  if (!getTenant(req.params.id)) return res.status(404).json({ error: "החיבור לא נמצא" });
  await dropSession(req.params.id);
  removeTenant(req.params.id);
  res.json({ ok: true });
});

// התראה לקטי מסוכן (מאיה וכו'): טקסט + קולי, רק למספר של קטי. מוגן במפתח NOTIFY_KEY.
app.post("/api/notify", async (req, res) => {
  const key = String(req.get("x-notify-key") || "");
  const want = process.env.NOTIFY_KEY || "";
  const ok = want && key.length === want.length && crypto.timingSafeEqual(Buffer.from(key), Buffer.from(want));
  if (!ok) return res.status(401).json({ error: "אין הרשאה" });
  const text = String(req.body?.text || "").trim().slice(0, 3000);
  const taskIn = req.body?.task && typeof req.body.task === "object" ? req.body.task : null;
  if (!text && !taskIn) return res.status(400).json({ error: "חסר טקסט" });
  try {
    // סוכן רושם משימה בלוח. התראה מיידית רק אם היא מחכה לקטי; כל השאר נכנס להודעת הבוקר/ערב.
    let task = null, alerted = false;
    if (taskIn) {
      const r = T.add(taskIn);
      task = r.task;
      if (task.status === "waiting" && !text) { await notifyOwner({ text: waitingAlert(task), voice: false }); alerted = true; }
    }
    const out = text ? await notifyOwner({ text: task?.status === "waiting" ? `${text}\n\n(#${task.id} · "מאשרת ${task.id}" / "תדחי ${task.id}")` : text, voice: req.body?.voice !== false, speech: req.body?.speech ? String(req.body.speech).slice(0, 3500) : undefined }) : {};
    res.json({ ok: true, ...out, task: task && { id: task.id, status: task.status }, alerted });
  } catch (e) {
    res.status(503).json({ error: e.message });
  }
});

// ── לוח המשימות ──
const notifyKeyOk = (req) => {
  const key = String(req.get("x-notify-key") || ""), want = process.env.NOTIFY_KEY || "";
  return want && key.length === want.length && crypto.timingSafeEqual(Buffer.from(key), Buffer.from(want));
};
const boardOk = (req) => {
  const k = String(req.query.k || ""), want = boardToken();
  return want && k.length === want.length && crypto.timingSafeEqual(Buffer.from(k), Buffer.from(want));
};
const pub = (t) => ({ id: t.id, cat: t.cat, agent: t.agent, title: t.title, detail: t.detail, link: t.link, status: t.status, statusLabel: STATUS[t.status], note: t.note || "", remindAt: t.remindAt || 0, updatedAt: new Date(t.updatedAt).toISOString() });
// הסוכנים (דרך Make): {action:"list", cat?, status?} · {action:"add", task:{...}} · {action:"update", id, status?, note?, detail?}
app.post("/api/tasks/agent", async (req, res) => {
  if (!notifyKeyOk(req)) return res.status(401).json({ error: "אין הרשאה" });
  const b = req.body || {};
  try {
    if (b.action === "add") {
      const { task, created } = T.add(b.task || b);
      if (task.status === "waiting" && !b.quiet) await notifyOwner({ text: waitingAlert(task), voice: false }).catch(e => console.error("[tasks] התראה נכשלה:", e.message));
      console.log(`[tasks] #${task.id} ${created ? "נפתחה" : "עודכנה"} · ${task.cat} · ${task.status} · ${task.agent}`);
      return res.json({ ok: true, created, task: pub(task) });
    }
    if (b.action === "update") {
      const t = T.update(b.id, { status: b.status, note: b.note, detail: b.detail }, String(b.agent || "סוכן").slice(0, 40));
      if (!t) return res.status(404).json({ error: "לא נמצאה משימה" });
      if (b.status === "waiting") await notifyOwner({ text: waitingAlert(t), voice: false }).catch(() => {});
      return res.json({ ok: true, task: pub(t) });
    }
    const status = b.status ? String(b.status).split(",") : undefined;
    return res.json({ ok: true, tasks: T.list({ cat: b.cat, status, open: !status }).slice(0, 60).map(pub) });
  } catch (e) { res.status(400).json({ error: e.message }); }
});
app.get("/tasks", (req, res) => {
  if (!boardOk(req)) return res.status(404).send("לא נמצא");
  res.set("Cache-Control", "no-store").type("html").send(boardPage(String(req.query.k), res.locals.nonce));
});
app.post("/tasks/:id", (req, res) => {
  if (!boardOk(req)) return res.status(404).json({ error: "לא נמצא" });
  const status = String(req.body?.status || "");
  if (!["approved", "done", "postponed"].includes(status)) return res.status(400).json({ error: "סטטוס לא תקין" });
  const patch = { status };
  if (status === "postponed") patch.remindAt = ilAt(9, 0, 1);
  const t = T.update(req.params.id, patch, "קטי (לוח)");
  t ? res.json({ ok: true }) : res.status(404).json({ error: "לא נמצאה משימה" });
});

app.use((_req, res) => res.status(404).json({ error: "לא נמצא" }));

app.listen(PORT, () => {
  console.log(`[server] פועל על פורט ${PORT}`);
  // קודם מפנים מקום בדיסק (אם צריך), ורק אז מתחברים לוואטסאפ.
  startJanitor(DATA_DIR, { alert: (text) => Promise.resolve().then(() => notifyOwner({ text, voice: false })).catch(() => {}) });
  const created = ensureDefaultTenant();
  if (created) console.log(`[server] נוצר חיבור ראשון: ${created.tenant.name} (${created.tenant.id})`);
  for (const t of listTenants()) {
    // אבחון (בלי תוכן): איזה סוג תשובות מוגדר לכל חיבור, וכמה מידע עסקי יש בו
    const p = t.profile || {};
    console.log(`[server] חיבור ${t.id}: ${t.name} | סוג: ${p.kind} | עסק: ${p.businessName || "-"} | תיאור: ${(p.about || "").length} תווים | שירותים: ${(p.services || "").length} | שאלות ותשובות: ${(p.faq || []).length} | קישור קביעה: ${p.bookingLink ? "יש" : "אין"}`);
    if (t.approved === false) continue; // ממתין לאישור — לא מתחברים לוואטסאפ
    startSession(t.id).catch(e => console.error(`[${t.id}] start:`, e.message));
  }
  scheduleCatchup();
  diagnoseOpenAI();
  diagnoseClaude();
  startWatchdog();
  startTaskScheduler((text) => notifyOwner({ text, voice: false }));
});
