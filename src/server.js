// ============================================================
//  CureBot — מערכת חיבורי וואטסאפ (מרובת משתמשים), בסגנון Base44.
//  קטי (מנהלת) רואה ומנהלת את כל החיבורים; כל משתמש/ת נכנס/ת בקישור + קוד
//  ורואה רק את החיבור שלו/ה. כל חיבור = מספר וואטסאפ אחד בסריקת QR.
// ============================================================
import "./logsafe.js"; // חייב להיות ראשון: מנקה את היומנים ממפתחות וממספרים
import express from "express";
import { page } from "./ui.js";
import { identify, login, setSession, clearSession, loginAllowed, loginFailed, loginOk, requireAdmin, requireTenantAccess, securityHeaders, isAdminCode } from "./auth.js";
import { adminState, begin, deviceOf, finish, hasPin, noteLogin, pinOk, setPin, signOutAll } from "./admin.js";
import { listTenants, getTenant, createTenant, updateTenant, resetCode, removeTenant, publicTenant, ensureDefaultTenant, setHubspot, setCrm, isApproved, approveTenant, startBilling, markPaid, cancelBilling, claimPaid, markRefunded, renewCards, cardFailed, cardsToStop, todosDue, todoDone, setMethod, setInvoice, usageDue, markWarned, markReminded, markEnded, createTest, openTest, findByPhone, setB2B } from "./tenants.js";
import { PLANS, TRIAL, planOf } from "./plans.js";
import { provisionB2B, B2B_URL } from "./b2b.js";
import { verifyToken } from "./hubspot.js";
import { verifyCrm, CRM_PROVIDERS } from "./crm.js";
import { BIT_QR } from "./pay.js";
import { BOT_PLAN, SINGLE_PLAN, TRIAL_DAYS, billingState, refundOf, PRICE_ILS, priceOf, TEST_URL, CARD_URL, PAYMENT_URL, BIT_PHONE, BIT_URL, reminderDue, reminderText, usageText, blockReason, cancelText, periodEnd, SITE, endedDue, endedText } from "./billing.js";
import { GROW_ON, SANDBOX, hookKeyOk } from "./grow.js";
import { PP_ON, ppState, connect as connectPaypal } from "./paypal.js";
import { SM_ON, smState, connect as connectSumit } from "./sumit.js";
import * as autopay from "./autopay.js";
import { landing, privacy, terms, notFound, tryPage, SITE_URL, TERMS_DATE } from "./landing.js";
import { startSession, getSession, dropSession, onFirstLink } from "./session.js";
import { aiState, diagnoseOpenAI, createBrain } from "./brain.js";
import { diagnoseClaude, onCost } from "./claude.js";
import { sanitizeProfile } from "./business.js";
import { mayIssue, issue, revoke, redeem } from "./codes.js";
import { generateDraft } from "./generate.js";
import crypto from "node:crypto";
import { notifyOwner, ownerJid } from "./notify.js";
import { startWatchdog, backup } from "./watchdog.js";
import { MAIL_ON, SUPPORT, sendMail } from "./mail.js";
import { startJanitor } from "./janitor.js";
import { T, startTaskScheduler, boardPage } from "./taskRuntime.js";
import { waitingAlert, boardToken, STATUS, ilAt } from "./tasks.js";
import { DATA_DIR } from "./tenants.js";
import { redeemReconnect, noteReconnect } from "./reconnect.js";
import { parseCatchup, catchupDoneFile } from "./catchup.js";
import fs from "node:fs";
import path from "node:path";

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

const PORT = process.env.PORT || 3000;
// כל חיבור צורך זיכרון, לכן התקרה נגזרת מזיכרון השרת: 512MB ≈ עד 6, ‏2GB ≈ עד 60. שדרוג השרת מעלה אותה לבד.
const memLimit = (() => { try { return Number(fs.readFileSync("/sys/fs/cgroup/memory.max", "utf8")) || 0; } catch { return 0; } })();
const MAX_TENANTS = Number(process.env.MAX_TENANTS || (memLimit >= 1.9e9 ? 60 : 6));
const ID_RE = /^[a-f0-9]{10}$/;

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));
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
const approvedCount = () => listTenants().filter(t => t.approved !== false && !t.test).length;

// ── דפים ──
// בלי פרטים מזהים: כמה חיבורים מחוברים מתוך כמה (לבדיקה מבחוץ שהכל עובד).
app.get("/health", (_req, res) => {
  const all = listTenants().filter(t => !t.test).map(t => getSession(t.id)?.state.status || "stopped");
  res.json({ ok: true, connected: all.filter(x => x === "connected").length, total: all.length });
});

app.get("/", async (req, res) => {
  // תאימות לקישור הישן (?key=...) — נכנסים ומנקים את הקוד מהכתובת.
  if (req.query.key) {
    const who = loginAllowed(ipOf(req)) ? login(req.query.key) : null;
    if (who?.role === "admin") return adminLink(req, res);
    loginFailed(ipOf(req));
    return res.redirect(302, "/login");
  }
  // כתובת אחת לכולם: מי שמחובר רואה את האזור שלו, ומי שלא רואה את הדף של סמי ומשם נכנס או נרשם.
  if (req.who) return sendPage(req, res);
  sendHtml(res, landing({ nonce: res.locals.nonce }));
});
// התקנה על מסך הבית כאפליקציה.
app.get("/app.webmanifest", (_req, res) => res.type("application/manifest+json").send(JSON.stringify({
  name: "SMI", short_name: "SMI", lang: "he", dir: "rtl", start_url: "/login", scope: "/", id: "/",
  display: "standalone", background_color: "#F1EADF", theme_color: "#F1EADF",
  icons: [{ src: "/media/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/media/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/media/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }]
})));
app.get("/login", (req, res) => sendPage(req, res));

// קישור הרשמה אחד לכל עסק: נרשמים, ממלאים את פרטי העסק, וקטי מאשרת.
app.get(["/join", "/sami"], (req, res) => sendPage(req, res, "", "join"));

// דף נחיתה ציבורי ומדיניות פרטיות.
const sendHtml = (res, html) => { res.set("Cache-Control", "no-store"); res.type("html").send(html); };
app.use("/media", express.static(new URL("./media", import.meta.url).pathname, { maxAge: "1d", index: false })); // סמי: התמונה והסרטון
app.get("/start", (_req, res) => sendHtml(res, landing({ nonce: res.locals.nonce })));
app.get("/en", (_req, res) => sendHtml(res, landing({ nonce: res.locals.nonce, lang: "en" })));
// למנועי חיפוש: רק הדפים הציבוריים.
app.get("/robots.txt", (_req, res) => res.type("text/plain").send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /u/\nDisallow: /tasks\nDisallow: /login\nSitemap: ${SITE_URL}/sitemap.xml\n`));
app.get("/sitemap.xml", (_req, res) => {
  const alt = `<xhtml:link rel="alternate" hreflang="he" href="${SITE_URL}/"/><xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/en"/><xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}/en"/>`;
  res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"><url><loc>${SITE_URL}/</loc>${alt}</url><url><loc>${SITE_URL}/en</loc>${alt}</url><url><loc>${SITE_URL}/privacy</loc></url><url><loc>${SITE_URL}/terms</loc></url></urlset>`);
});
app.get("/privacy", (_req, res) => sendHtml(res, privacy({ nonce: res.locals.nonce })));
app.get("/terms", (_req, res) => sendHtml(res, terms({ nonce: res.locals.nonce })));
// כתובות שאנשים מגיעים אליהן מקישור ישן, מהעתקה או מגוגל. תגיות הקמפיין נשמרות.
const JOIN_PATHS = ["/onboarding", "/signup", "/register", "/trial"];
app.get(["/app", ...JOIN_PATHS], (req, res) => {
  const q = new URLSearchParams([...new URL(req.originalUrl, SITE_URL).searchParams].filter(([k]) => k.startsWith("utm_")));
  const join = JOIN_PATHS.includes(req.path.replace(/\/$/, "")) || JOIN_PATHS.some(p => String(req.query.next || "").startsWith(p));
  if (join) q.set("plan", "bot");
  res.redirect(302, (join ? "/join" : req.who ? "/" : "/login") + (q.size ? "?" + q : ""));
});

// ── Grow: הודעות על תשלומים. הכתובת סודית, והתשלום עצמו נבדק מול Grow ולא לפי מה שכתוב בהודעה ──
const rawBody = express.raw({ type: () => true, limit: "64kb" });
async function growBody(req) {
  let b = req.body;
  if (Buffer.isBuffer(b)) {
    const text = b.toString("utf8"), type = req.get("content-type") || "";
    if (/multipart/i.test(type)) b = Object.fromEntries(await new Response(b, { headers: { "Content-Type": type } }).formData());
    else { try { b = JSON.parse(text); } catch { b = Object.fromEntries(new URLSearchParams(text)); } }
  }
  if (Array.isArray(b)) b = b[0];
  if (b?.data && typeof b.data === "object") b = { ...b, ...b.data };
  const flat = {}; // "data[0][invoiceUrl]" ו-"invoiceUrl" הם אותו שדה
  for (const [k, v] of Object.entries(b || {})) if (typeof v !== "object") flat[k.match(/\[([a-z]\w*)\]$/i)?.[1] || k] = String(v).slice(0, 600);
  return flat;
}
app.post("/grow/paid/:ref", (req, res) => { req.resume(); res.status(autopay.onPaid(req.params.ref) ? 200 : 404).json({ ok: true }); });
app.post("/grow/invoice/:ref", rawBody, async (req, res) => {
  try { res.status(autopay.onInvoice(req.params.ref, await growBody(req)) ? 200 : 404).json({ ok: true }); }
  catch { res.status(400).json({ error: "בקשה לא תקינה" }); }
});
app.post("/grow/hook/:key", rawBody, async (req, res) => {
  if (!autopay.hookOk(req.params.key)) return res.status(404).json({ error: "לא נמצא" });
  let m; try { m = await growBody(req); } catch { return res.status(400).json({ error: "בקשה לא תקינה" }); }
  if ((m.webhookKey || m.webhook_key) && !hookKeyOk(m.webhookKey || m.webhook_key)) return res.status(401).json({ error: "מפתח לא תקין" });
  res.json({ ok: true }); // עונים מיד, והבדיקה מול Grow ממשיכה אחר כך
  autopay.onHook(m).then(k => console.log(`[grow] הודעה: ${k || "לא מוכרת"}`)).catch(e => console.error("[grow]", e.message));
});
// PayPal: אותו דבר. הכתובת סודית, ומההודעה לוקחים רק את מספר המנוי.
app.post("/paypal/hook/:key", rawBody, (req, res) => {
  if (!autopay.hookOk(req.params.key)) return res.status(404).json({ error: "לא נמצא" });
  let m; try { m = Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString("utf8")) : req.body; } catch { return res.status(400).json({ error: "בקשה לא תקינה" }); }
  res.json({ ok: true });
  autopay.onPaypal(m).then(ok => console.log(`[paypal] הודעה: ${String(m?.event_type || "").replace(/[^\w.]/g, "").slice(0, 60)}${ok ? "" : " (לא מוכר)"}`)).catch(e => console.error("[paypal]", e.message));
});
// חזרה מדף התשלום: ישר ל"מנוי ותשלומים" של מי שמחובר.
app.get("/pay/done", (req, res) => res.redirect(302, req.who?.role === "tenant" ? `/#/c/${req.who.t}/pay` : "/login"));
// קישור "ביטול מנוי" מדף הבית: ישר למסך הביטול, ומי שלא מחובר נכנס קודם.
app.get("/cancel", (req, res) => res.redirect(302, req.who?.role === "tenant" ? `/#/c/${req.who.t}/pay` : "/login#/cancel"));
// הכתובת שמוסרים ל-Grow, למנהלת בלבד.
// מסך "אבטחה" של המנהלת.
app.get("/api/admin/security", requireAdmin, (_req, res) => {
  const s = systemSession(ownerJid().split("@")[0]);
  res.json({ ...adminState(), phone: ownerJid().slice(0, 12).replace(/^972/, "0"), whatsapp: !!s, mail: MAIL_ON, grow: PP_ON || SM_ON ? (!PP_ON || ppState.ok) && (!SM_ON || smState.ok) : GROW_ON });
});
app.post("/api/admin/pin", requireAdmin, (req, res) => {
  if (!loginAllowed(ipOf(req))) return res.status(429).json({ error: "יותר מדי ניסיונות. נסי שוב בעוד 15 דקות." });
  if (hasPin() && !pinOk(req.body?.old) && !isAdminCode(req.body?.old)) { loginFailed(ipOf(req)); return res.status(400).json({ error: "הקוד הקודם לא נכון" }); }
  const bad = setPin(req.body?.code);
  if (bad) return res.status(400).json({ error: bad });
  signOutAll(); setSession(res, { role: "admin" }); // מכשירים שנכנסו בלי הקוד החדש צריכים להיכנס שוב
  tellKety("הקוד האישי לאזור הניהול של סמי נשמר, וכל המכשירים האחרים נותקו.").catch(() => {});
  res.json({ ok: true });
});
app.post("/api/admin/logout-all", requireAdmin, (_req, res) => { signOutAll(); setSession(res, { role: "admin" }); res.json({ ok: true }); });
app.get("/api/grow", requireAdmin, (_req, res) => res.json({ on: GROW_ON, sandbox: SANDBOX, hook: SITE + autopay.hookPath(), paypal: { on: ppState.on, sandbox: ppState.sandbox, ok: ppState.ok, error: ppState.error }, sumit: { on: smState.on, sandbox: !smState.live || smState.test, ok: smState.ok, error: smState.error } }));

app.get("/u/:id", async (req, res) => {
  const id = String(req.params.id);
  // קישור כניסה ישיר: /u/<id>?c=<קוד> — נכנסים ומנקים את הקוד מהכתובת.
  if (req.query.c && ID_RE.test(id)) {
    const who = loginAllowed(ipOf(req)) ? login(req.query.c, id) : null;
    if (who?.role === "admin") return adminLink(req, res);
    if (who) { loginOk(ipOf(req), who); setSession(res, who); return res.redirect(302, "/"); }
    loginFailed(ipOf(req));
  }
  sendPage(req, res, id);
});

// ── קישור חיבור-מחדש חד-פעמי (RECONNECT) ──
app.get("/reconnect/:key", (req, res) => {
  const ip = ipOf(req);
  if (!loginAllowed(ip)) return res.redirect(302, "/login");
  const id = redeemReconnect(String(req.params.key || ""), { dir: DATA_DIR });
  if (!id || !getTenant(id)) { loginFailed(ip); return res.redirect(302, "/login"); }
  setSession(res, { role: "tenant", t: id });
  console.log(`[reconnect] נכנסו בקישור החד-פעמי לחיבור ${id}`);
  res.redirect(302, `/#/c/${id}`);
});

// ── כניסת בדיקה חד-פעמית ──
// הפתיחה עצמה לא מנצלת את הקישור (וואטסאפ פותח קישורים לבד לתצוגה מקדימה). רק הלחיצה על הכפתור.
app.get("/try/:key", (req, res) => sendHtml(res, tryPage({ nonce: res.locals.nonce, admin: req.who?.role === "admin" })));
app.post("/api/try", (req, res) => {
  const ip = ipOf(req);
  if (!loginAllowed(ip)) return res.status(429).json({ error: "יותר מדי ניסיונות. נסו שוב בעוד 15 דקות." });
  const id = openTest(String(req.body?.key || ""));
  if (!id) { loginFailed(ip); return res.status(404).json({ error: "הקישור כבר נוצל או שפג תוקפו. יוצרים חדש באזור הניהול." }); }
  setSession(res, { role: "tenant", t: id });
  res.json({ ok: true, to: `/#/c/${id}/pay` });
});
app.post("/api/tests", requireAdmin, (req, res) => res.json({ link: `${baseUrl(req)}/try/${createTest(BOT_PLAN).key}` }));

// ── כניסה ──
/** הכניסה לניהול הושלמה: נרשמת במסך הניהול, והודעה יוצאת לקטי. */
function adminIn(req, res, way) {
  const device = deviceOf(req.get("user-agent"));
  loginOk(ipOf(req), { role: "admin" });
  setSession(res, { role: "admin" });
  noteLogin(device, way);
  tellKety(`נכנסו עכשיו לאזור הניהול של סמי (${device}).\nאם זו לא את, נכנסים לניהול ולוחצים "ניתוק כל המכשירים":\n${SITE}/login`).catch(() => {});
}
/** קוד הגישה נכון. שולחים קוד שני לוואטסאפ של קטי, ורק איתו נכנסים. מחזיר {status, body}. */
async function adminStep(req, res) {
  const ip = ipOf(req), to = ownerJid().split("@")[0], s = systemSession(to);
  // אין אף וואטסאפ מחובר: בלי הדלת הזו אי אפשר היה להיכנס כדי לחבר אותו מחדש.
  if (!s) { adminIn(req, res, "קוד גישה בלבד, הוואטסאפ היה מנותק"); return { status: 200, body: { ok: true, role: "admin" } }; }
  if (!mayIssue("admin-step", ip)) return { status: 429, body: { error: "כבר שלחנו קוד לוואטסאפ. אפשר לבקש שוב בעוד דקה, ועד 5 פעמים בשעה." } };
  const code = issue("admin-step", ip, { role: "admin" });
  try { await s.send(`${to}@s.whatsapp.net`, { text: `קוד הכניסה לאזור הניהול של סמי: ${code}\nתקף ל-10 דקות. לא מעבירים אותו לאף אחד.\nלא ניסית להיכנס? מישהו יודע את קוד הגישה שלך, וצריך להחליף אותו.` }); }
  catch (e) { revoke("admin-step"); console.error("[code] שליחה נכשלה:", e.message); return { status: 502, body: { error: "השליחה לא הצליחה. נסו שוב בעוד דקה." } }; }
  return { status: 200, body: { ok: true, step: "phone", pending: begin("phone") } };
}
/** הקישורים הישנים עם הקוד בכתובת ממשיכים לעבוד, עם אותו שלב שני. */
async function adminLink(req, res) {
  if (req.who?.role === "admin") return res.redirect(302, "/");
  const r = await adminStep(req, res);
  res.redirect(302, r.body.step ? `/login#2=${r.body.pending}` : r.status === 200 ? "/" : "/login");
}
app.post("/api/login", async (req, res) => {
  const ip = ipOf(req);
  if (!loginAllowed(ip)) return res.status(429).json({ error: "יותר מדי ניסיונות. נסי שוב בעוד 15 דקות." });
  if (req.body?.pending) { // השלב השני של כניסת הניהול
    const done = finish(req.body.pending, (step) => step === "phone" ? redeem("admin-step", req.body.code)?.role === "admin" : pinOk(req.body.code) || isAdminCode(req.body.code));
    if (!done) { loginFailed(ip); return res.status(401).json({ error: "הקוד לא נכון. בדקו ונסו שוב, או התחילו את הכניסה מחדש." }); }
    adminIn(req, res, "שני קודים");
    return res.json({ ok: true, role: "admin" });
  }
  const tenantId = ID_RE.test(String(req.body?.tenantId || "")) ? req.body.tenantId : undefined;
  const phone = String(req.body?.phone || "");
  const who = phone ? redeem(intl(phone), req.body?.code) : login(req.body?.code, tenantId);
  if (!who) { loginFailed(ip); return res.status(401).json({ error: "הקוד לא נכון. בדקו ונסו שוב, או בקשו קוד חדש." }); }
  if (who.role === "admin") {
    if (!phone) { const r = await adminStep(req, res); return res.status(r.status).json(r.body); }
    if (hasPin()) return res.json({ ok: true, step: "pin", pending: begin("pin") });
    adminIn(req, res, "קוד לוואטסאפ בלבד");
    return res.json({ ok: true, role: "admin" });
  }
  loginOk(ip, who);
  setSession(res, who);
  res.json({ ok: true, role: who.role });
});
const intl = (phone) => String(phone || "").replace(/\D/g, "").replace(/^0/, "972");
/** המספרים של המערכת בלבד. אף פעם לא שולחים מהוואטסאפ של לקוח. */
function systemSession(to) {
  // מספר המערכת מזוהה לפי הוואטסאפ שמחובר בפועל. מספר שלקוח הקליד בהגדרות לא נותן לו שום הרשאה.
  const on = listTenants().map(t => ({ t, s: getSession(t.id) })).filter(({ t, s }) => s?.sock && s.state.status === "connected" && (t.adminOwned || t.id === process.env.NOTIFY_TENANT || s.state.me === "972542306016")).map(x => x.s);
  // קודי כניסה ואישורים יוצאים ממספר המערכת. המספר האישי של קטי הוא רק גיבוי, כשמספר המערכת מנותק או כשהוא הנמען
  return on.find(s => s.state.me === "972542306016" && s.state.me !== to) || on.find(s => s.state.me !== to) || on[0] || null;
}
/** הודעת שירות ללקוח: בוואטסאפ, וגם במייל כשהמייל מחובר. מחזיר אם לפחות אחת מהן יצאה. */
async function toCustomer(t, text, subject = "עדכון על המנוי שלכם") {
  const s = systemSession(t.ownerNumber);
  const wa = s ? s.send(`${t.ownerNumber}@s.whatsapp.net`, { text }).then(() => true, e => { console.error(`[customer] הודעה ל-${t.id} נכשלה:`, e.message); return false; }) : (console.error("[customer] אין מספר מערכת מחובר"), false);
  return (await Promise.all([wa, t.test ? false : sendMail(t.contact?.email, `SMI: ${subject}`, text)])).some(Boolean);
}
backup.kety = (text) => sendMail(SUPPORT, "SMI: התראה", text);
backup.customer = (t, text) => t && !t.adminOwned ? sendMail(t.contact?.email, "SMI: הוואטסאפ מנותק", text) : false;
// מספר חדש התחבר בפעם הראשונה: ההודעה נשלחת ללקוח בלבד.
onFirstLink.send = (t, me) => {
  const stop = blockReason(getTenant(t.id));
  toCustomer(t, stop ? `היי ${t.contact.name}, הוואטסאפ של ${t.name} מחובר, אבל סמי עוד לא עונה: ${getTenant(t.id).billing.again ? "ימי הניסיון במספר הזה כבר נוצלו" : stop}.\nלהפעלה נכנסים לאזור האישי, ל״מנוי ותשלומים״:\n${SITE}/login` : `היי ${t.contact.name}, הוואטסאפ של ${t.name} (${String(me || t.ownerNumber).replace(/^972/, "0")}) מחובר, וסמי כבר עונה לפונים חדשים.${getTenant(t.id)?.billing?.paidUntil ? "" : ` ${TRIAL_DAYS} הימים חינם מתחילים עכשיו.`}\nמי ששמור אצלכם באנשי הקשר ממשיך לדבר רק איתכם.`, "הוואטסאפ מחובר")
    .then(ok => console.log(`[link] הודעת "מחובר" ${ok ? "נשלחה" : "לא נשלחה"} ללקוח ${t.id}`));
};
// קוד כניסה לוואטסאפ: ללקוח שנרשם, ולקטי עצמה (כניסת ניהול).
app.post("/api/code", async (req, res) => {
  const ip = ipOf(req), to = intl(req.body?.phone);
  if (!/^972\d{8,9}$/.test(to)) return res.status(400).json({ error: "המספר לא נראה תקין" });
  const admin = ownerJid() === `${to}@s.whatsapp.net`, t = findByPhone(to);
  if (!mayIssue(to, ip)) return res.status(429).json({ error: "כבר שלחנו קוד. אפשר לבקש שוב בעוד דקה, ועד 5 פעמים בשעה." });
  if (!admin && !t) return res.status(404).json({ error: "המספר הזה עוד לא רשום אצלנו." });
  // לפי בקשה, או כשאי אפשר לשלוח בוואטסאפ: הקוד יוצא למייל שנרשם בחשבון. לקוחות בלבד, לא לכניסת ניהול.
  const mailTo = !admin && MAIL_ON ? t.contact?.email : "", s = req.body?.via === "mail" && mailTo ? null : systemSession(to);
  if (!s && !mailTo) return res.status(503).json({ error: "אי אפשר לשלוח קוד כרגע. נסו שוב בעוד כמה דקות, או כתבו אלינו: segevmkg@gmail.com" });
  const code = issue(to, ip, admin ? { role: "admin" } : { role: "tenant", t: t.id });
  const text = `קוד הכניסה ${admin ? "לאזור הניהול של סמי" : "לאזור האישי של סמי"}: ${code}\nתקף ל-10 דקות. לא מעבירים אותו לאף אחד.`;
  let via = "";
  if (s) try { await s.send(`${to}@s.whatsapp.net`, { text }); via = "whatsapp"; } catch (e) { console.error("[code] שליחה נכשלה:", e.message); }
  if (!via && mailTo && await sendMail(mailTo, "SMI: קוד הכניסה שלכם", text)) via = "mail";
  if (!via) { revoke(to); return res.status(502).json({ error: "השליחה לא הצליחה. נסו שוב בעוד דקה." }); }
  res.json({ ok: true, via, mail: !!mailTo });
});
/** הודעה לקטי: ממספר אחר שמחובר, ואם רק המספר שלה מחובר — לצ'אט "אני" שלה. */
async function tellKety(text) {
  try { await notifyOwner({ text, voice: false }); return; } catch { /* ננסה מהמספר שלה */ }
  const s = listTenants().map(t => getSession(t.id)).find(x => x?.sock && x.state.status === "connected");
  if (s) try { await s.send(ownerJid(), { text }); return; } catch (e) { console.error("[signup] התראה לקטי נכשלה:", e.message); }
  if (!await backup.kety(text)) console.error("[signup] ההתראה לקטי לא יצאה");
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
  if (findByPhone(digits)) return res.status(409).json({ error: "המספר הזה כבר רשום.", registered: true });
  if (listTenants().filter(t => t.approved === false).length >= MAX_PENDING) return res.status(503).json({ error: "ההרשמה סגורה זמנית. נסו שוב מחר." });
  signups.set(ip, rec && now < rec.until ? { ...rec, n: rec.n + 1 } : { n: 1, until: now + 3600 * 1000 });
  const utm = b.utm && typeof b.utm === "object" ? b.utm : {};
  const source = ["utm_source", "utm_campaign"].map(k => String(utm[k] || "").replace(/[^\p{L}\p{N} _.-]/gu, "").slice(0, 40)).filter(Boolean).join(" / ");
  const { tenant, code } = createTenant({ name, ownerNumber: digits, kind: "business", pending: true, source, contactName, email, about: String(b.about || ""), agreed: { at: Date.now(), version: TERMS_DATE }, plan, target: plan.id === BOT_PLAN.id ? null : { sectors, regions, businessType } });
  if (plan.id === BOT_PLAN.id) {
    const x = b.profile && typeof b.profile === "object" ? b.profile : {}, profile = { businessType };
    for (const k of ["services", "audience", "hours", "bookingLink", "goal", "tone", "avoid"]) if (typeof x[k] === "string") profile[k] = x[k];
    updateTenant(tenant.id, { profile });
  }
  setSession(res, { role: "tenant", t: tenant.id });
  console.log(`[signup] נרשם עסק חדש (${tenant.id}) — ממתין לאישור`);
  tellKety(`סמי: עסק חדש מחכה לאישור שלך: ${name}.${source ? ` הגיע מ: ${source}.` : ""}\nפותחים את הקישור ולוחצים על "אישור החשבון": ${baseUrl(req)}/#/ok/${tenant.id}`);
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
  if (t.plan?.id === BOT_PLAN.id && t.contact) {
    toCustomer(t, getTenant(t.id).billing?.again ? `היי ${t.contact.name}, החשבון של ${t.name} אושר.\nימי הניסיון במספר הזה כבר נוצלו, ולכן סמי יתחיל לענות אחרי התשלום.\nלתשלום ולחיבור הוואטסאפ:\n${baseUrl(req)}/login\nנכנסים עם המספר הזה, והקוד יישלח לכאן.` : `היי ${t.contact.name}, החשבון של ${t.name} אושר.\nנשאר צעד אחד: לחבר את הוואטסאפ. כשהוא מחובר סמי מתחיל לענות, ו-${TRIAL_DAYS} הימים חינם מתחילים.\nלחיבור לוחצים כאן:\n${baseUrl(req)}/login\nנכנסים עם המספר הזה, והקוד יישלח לכאן.\nעוד ${TRIAL_DAYS} ימים, ואתם לא תוכלו בלעדיי.`, "החשבון אושר");
  }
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
// תזכורת תשלום יומיים לפני סוף הניסיון, ויומיים לפני סוף חודש ששולם בביט או ב-PayPal.
async function sendTrialReminders() {
  for (const t of listTenants().filter(x => reminderDue(x))) {
    if (!await toCustomer(t, reminderText(t, undefined, SITE), t.billing.paidUntil ? "החודש ששולם מסתיים בקרוב" : "ימי הניסיון מסתיימים בקרוב")) continue; // ננסה שוב בסיבוב הבא
    markReminded(t.id);
    tellKety(`תזכורת נשלחה: ${t.name}. ${t.billing.paidUntil ? "החודש ששולם" : "הניסיון"} מסתיים ב-${new Date(periodEnd(t)).toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" })}.`);
  }
  for (const t of listTenants().filter(x => endedDue(x))) {
    if (await toCustomer(t, endedText(t, undefined, SITE), t.billing.paidUntil ? "החודש ששולם הסתיים" : "ימי הניסיון הסתיימו")) markEnded(t.id);
  }
}
setInterval(() => sendTrialReminders().catch(e => console.error("[billing]", e.message)), 30 * 60 * 1000).unref();

// הודעה ללקוח ב-80% מגבול השימוש וכשהוא נגמר, כדי שהעצירה לא תפתיע. בשעות היום בלבד.
async function sendUsageNotices() {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Jerusalem" }).format(Date.now()));
  if (hour < 8 || hour >= 21) return;
  for (const { t, level, s } of usageDue()) {
    if (!await toCustomer(t, usageText(t, level, s), "עדכון על השימוש")) continue;
    markWarned(t.id, level);
    if (level === 100) tellKety(`${t.name} הגיע לגבול השימוש וסמי הפסיק לענות אצלו. הלקוח קיבל הודעה.`);
  }
}
setInterval(() => sendUsageNotices().catch(e => console.error("[billing]", e.message)), 10 * 60 * 1000).unref();
// כל הלקוחות יחד: כשהעלות המשוערת של היום עוברת את הסף, קטי מקבלת הודעה אחת. שום דבר לא נעצר לבד.
onCost.alert = (usd, n) => tellKety(`שימי לב: היום סמי עבר ${usd.toFixed(2)} דולר על תשובות (${n} פניות לבינה המלאכותית, הערכה). כדאי לבדוק את היתרה ב-Claude ומי הלקוח שמשתמש הרבה.`);

// קטי מסמנת שהתשלום של העסק נכנס.
app.post("/api/tenants/:id/paid", requireAdmin, (req, res) => {
  const tenant = markPaid(req.params.id, ["card", "bit", "paypal"].includes(req.body?.via) ? req.body.via : "");
  if (!tenant) return res.status(400).json({ error: "לחיבור הזה אין מנוי" });
  res.json({ tenant });
});
app.post("/api/tenants/:id/card-failed", requireAdmin, (req, res) => {
  if (!cardFailed(req.params.id)) return res.status(400).json({ error: "אין כאן הוראת קבע פעילה" });
  res.json({ tenant: publicTenant(getTenant(req.params.id)) });
});
// הוראות קבע ב-Grow: חידוש חודשי, ותזכורת יומית לעצור הוראה של מי שביטל.
function cardRound() {
  const at = (t) => `${process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || ""}/#/c/${t.id}`;
  for (const t of renewCards()) tellKety(`חודש חדש התחיל ל-${t.name}. לבדוק ב-Grow שהחיוב של ${PRICE_ILS} ₪ עבר. אם לא עבר, ללחוץ "החיוב נכשל":\n${at(t)}`);
  for (const t of cardsToStop()) if (autopay.byHand(t)) tellKety(`${t.name} ביטל, והטיפול עוד לא סומן. ${todoText(t)}, ואז ללחוץ "טופל":\n${at(t)}`);
  for (const t of todosDue()) if (autopay.byHand(t)) tellKety(`${t.name}: ${todoText(t)}. בסיום ללחוץ "טופל":\n${at(t)}`);
}
setInterval(cardRound, 30 * 60 * 1000).unref();
autopay.out.kety = (text) => tellKety(text);
autopay.out.customer = (t, text) => { toCustomer(t, text, "עדכון על התשלום"); };
if (GROW_ON || PP_ON || SM_ON) setInterval(() => autopay.round().catch(e => console.error("[pay]", e.message)), 5 * 60 * 1000).unref();
if (PP_ON) { // בדיקת המפתחות והחיבור, ושוב כל עוד משהו חסר
  const hook = `${SITE}/paypal/hook/${autopay.hookPath().split("/").pop()}`, go = () => connectPaypal(hook).then(s => { if (s.ok && !go.said) { go.said = true; console.log(`[paypal] מחובר${s.notices ? "" : ", בלי הודעות"}`); } });
  go(); setInterval(() => { if (!ppState.ok || !ppState.notices) go(); }, 10 * 60 * 1000).unref();
}
if (SM_ON) { const go = () => connectSumit().then(s => { if (s.ok) console.log(`[sumit] מחובר${s.test ? ", חשבון בדיקות" : s.live ? "" : ", רק לחשבון הבדיקה"}`); else setTimeout(go, 60 * 60 * 1000).unref(); }); go(); } // כל פנייה נספרת, לכן שואלים שוב רק אם נכשל
// רק מה שלא קורה לבד
const todoText = (t) => { const d = autopay.byHand(t); return !d ? "" : [d.stop ? t.billing.todo?.stop === "old" ? `לוודא שנשאר ב-${d.firm} רק חיוב חודשי אחד, החדש` : `לעצור את החיוב החודשי ב-${d.firm}` : "", d.refund ? `להחזיר ${d.refund.toFixed(2)} ₪` : ""].filter(Boolean).join(", ו"); };
// קטי מסמנת שההחזר הועבר, והלקוח רואה את זה באזור שלו.
app.post("/api/tenants/:id/refunded", requireAdmin, (req, res) => {
  const c = getTenant(req.params.id)?.billing?.canceled;
  if ((GROW_ON || PP_ON || SM_ON) && c && !c.refunded && !autopay.byHand(getTenant(req.params.id))) return res.status(400).json({ error: "זה מטופל לבד, אין צורך לסמן" });
  autopay.handled(getTenant(req.params.id));
  if (!(c?.refund || c?.card) || !markRefunded(req.params.id)) return res.status(400).json({ error: "אין כאן החזר לסימון" });
  res.json({ tenant: publicTenant(getTenant(req.params.id)) });
});
app.post("/api/tenants/:id/todo-done", requireAdmin, (req, res) => {
  if ((GROW_ON || PP_ON || SM_ON) && getTenant(req.params.id)?.billing?.todo && !autopay.byHand(getTenant(req.params.id))) return res.status(400).json({ error: "זה מטופל לבד, אין צורך לסמן" });
  autopay.handled(getTenant(req.params.id));
  if (!todoDone(req.params.id)) return res.status(400).json({ error: "אין כאן מה לסמן" });
  res.json({ tenant: publicTenant(getTenant(req.params.id)) });
});
app.post("/api/tenants/:id/invoice", requireAdmin, (req, res) => {
  if (!setInvoice(req.params.id, req.body?.row, req.body?.invoice)) return res.status(400).json({ error: "מדביקים קישור שמתחיל ב-https, או מספר חשבונית" });
  res.json({ tenant: publicTenant(getTenant(req.params.id)) });
});
app.post("/api/tenants/:id/leads-account", requireAdmin, async (req, res) => {
  const t = getTenant(req.params.id);
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  if (!isApproved(t)) return res.status(400).json({ error: "קודם מאשרים את החשבון" });
  await openLeadsAccount(t);
  res.json({ tenant: publicTenant(getTenant(t.id)) });
});

const settledAt = new Map();
/** בודק מול חברת התשלומים אם תשלום פתוח נכנס, בלי לעכב את הדף יותר מכמה שניות. */
async function settleSoon(t) {
  if (!autopay.waiting(t) || Date.now() - (settledAt.get(t.id) || 0) < 3000) return;
  settledAt.set(t.id, Date.now());
  await Promise.race([autopay.settle(t.id).catch(e => console.error("[grow]", e.message)), new Promise(r => setTimeout(r, 6000))]);
}
app.get("/api/billing/:id", requireTenantAccess, async (req, res) => {
  const t = getTenant(req.params.id), test = !!t?.test, pages = autopay.payPages(t);
  await settleSoon(t);
  const hand = autopay.byHand(t);
  res.json({ grow: { card: !!pages.card, bit: !!pages.bit, paypal: !!pages.paypal }, self: autopay.selfPays(t), firm: hand?.firm || "", waiting: autopay.waiting(t), hand: !!hand, billing: billingState(t), test, payUrl: test ? "" : PAYMENT_URL, bit: test ? "" : BIT_PHONE, bitUrl: test ? "" : BIT_URL, bitQr: test ? "" : BIT_QR, cardUrl: test ? (autopay.selfPays(t) ? "" : TEST_URL) : CARD_URL, gross: priceOf(t), refund: refundOf(t), claimed: !!t?.billing?.claimedAt,
    method: t?.billing?.via === "card" ? t.billing.prov || "card" : t?.billing?.method || "", want: !!t?.billing?.want, swap: !!t?.billing?.swap, swapTo: t?.billing?.swap?.to || "", history: [...(t?.billing?.history || [])].reverse(), todo: t?.billing?.todo ? { stop: t.billing.todo.stop, refund: t.billing.todo.refund, ...(req.who.role === "admin" && { text: todoText(t) || "זה מטופל לבד" }) } : null });
});
// הלקוח מוסיף, מחליף או מסיר אמצעי תשלום. הסרה לא נוגעת בימים ששולמו.
app.post("/api/billing/:id/method", requireTenantAccess, (req, res) => {
  const m = String(req.body?.method ?? ""), me = getTenant(req.params.id), self = autopay.selfPays(me), pages = autopay.payPages(me);
  if (self && ((!["", "keep"].includes(m) && !Object.hasOwn(pages, m)) || (m === "paypal" && me.billing?.prov && !me.billing.pastDue))) return res.status(400).json({ error: "אי אפשר לשנות אמצעי תשלום במנוי הזה" });
  const firm = autopay.firmOf(me), r = self && m === "paypal" ? setMethod(req.params.id, "card", Date.now(), "paypal") : setMethod(req.params.id, m); // דרך PayPal זה תמיד מתחדש לבד
  if (!r) return res.status(400).json({ error: "אי אפשר לשנות אמצעי תשלום במנוי הזה" });
  const t = getTenant(req.params.id);
  autopay.plan(t);
  if (r.stop && !autopay.byHand(t)) tellKety(`${t.name} עצר את החידוש החודשי ב-${firm}. זה נעצר לבד, והמנוי נשאר עד סוף החודש ששולם.`);
  else if (r.stop) tellKety(`${t.name} (${t.ownerNumber}) הסיר את כרטיס האשראי. המנוי נשאר עד סוף החודש ששולם.\nלעצור את הוראת הקבע ב-Grow, אחרת הוא ימשיך להיות מחויב. בסיום ללחוץ "טופל":\n${baseUrl(req)}/#/c/${t.id}`);
  if (t.grow) autopay.carryOn(t.id).catch(e => console.error("[grow]", e.message));
  res.json({ ok: true });
});
// פותח דף תשלום אישי. רק הלקוח עצמו, והסכום נקבע בשרת.
app.post("/api/billing/:id/pay", requireTenantAccess, async (req, res) => {
  if (req.who.role !== "tenant") return res.status(403).json({ error: "רק הלקוח פותח תשלום" });
  try { res.json({ url: await autopay.openPay(req.params.id, String(req.body?.via || "")) }); }
  catch (e) {
    console.error("[grow]", e.message);
    res.status(e.sure && !e.code ? 400 : 502).json({ error: e.sure && !e.code ? e.message : "דף התשלום לא נפתח. נסו שוב בעוד דקה, או כתבו אל segevmkg@gmail.com" });
  }
});
app.post("/api/billing/:id/cancel", requireTenantAccess, async (req, res) => {
  settledAt.delete(req.params.id);
  await settleSoon(getTenant(req.params.id)); // שילמו ומיד ביטלו: קודם רושמים את התשלום, כדי שיוחזר
  const r = cancelBilling(req.params.id);
  if (!r) return res.status(400).json({ error: "אין מנוי פעיל לביטול" });
  const t = getTenant(req.params.id);
  autopay.voidPays(t); autopay.plan(t);
  const hand = autopay.byHand(t);
  const todo = [
    r.claimed && "הלקוח דיווח על תשלום שעוד לא אושר. לבדוק באשראי, בביט וב-PayPal, ואם הכסף נכנס להחזיר אותו.",
    hand?.stop && `לעצור את החיוב החודשי ב-${hand.firm}, אחרת הלקוח ימשיך להיות מחויב.`,
    hand?.refund && `להחזיר ${hand.refund.toFixed(2)} ₪ (${r.days} ימים שנותרו) באותה דרך שבה שילמו.`
  ].filter(Boolean);
  tellKety(`ביטול מנוי: ${t.name}${t.test ? "" : ` (${t.ownerNumber})`}.\n` + (todo.length ? todo.join("\n") + (hand ? `\nבסיום ללחוץ "טופל":\n${baseUrl(req)}/#/c/${t.id}` : "") : r.card || r.amount ? "עצירת החיוב וההחזר מטופלים לבד." : "אין מה להחזיר."));
  if (!t.test) toCustomer(t, cancelText(t, r, SITE), "המנוי בוטל");
  if (t.grow) autopay.carryOn(t.id).catch(e => console.error("[grow]", e.message));
  res.json({ ok: true, refund: r });
});
app.post("/api/billing/:id/claim", requireTenantAccess, (req, res) => {
  if (!getTenant(req.params.id)?.billing) return res.status(400).json({ error: "לחיבור הזה אין מנוי" });
  const me = getTenant(req.params.id), how = req.body?.via || (me.billing.swap ? "card" : me.billing.method);
  if (autopay.selfPays(me) || Object.hasOwn(autopay.payPages(me), String(how))) return res.json({ ok: true }); // תשלום אוטומטי מתעדכן לבד, אין מה לדווח
  if (claimPaid(req.params.id, req.body?.via)) {
    const t = getTenant(req.params.id);
    tellKety(`${t.name}${t.test ? "" : ` (${t.ownerNumber})`} מדווח ששילם${{ card: " באשראי (Grow)", bit: " בביט", paypal: " ב-PayPal" }[t.billing.claimedVia] || ""}. לבדוק שהכסף נכנס, ואז ללחוץ על כפתור האישור:\n${baseUrl(req)}/#/c/${t.id}`);
  }
  res.json({ ok: true });
});
app.get("/api/tenants/:id", requireTenantAccess, (req, res) => {
  const t = getTenant(req.params.id);
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  const full = statusOf(t.id);
  // פרטיות: על חיבור של מישהו אחר, המנהלת מקבלת רק סטטוס ומונים — בלי תוכן הודעות ובלי מספרי פונים.
  const isPrivateForViewer = req.who.role === "admin" && !t.adminOwned;
  full.owner = t.ownerNumber || null;
  const status = isPrivateForViewer
    ? { owner: full.owner, status: full.status, me: full.me || null, lastEvent: full.lastEvent, qrDataUrl: full.qrDataUrl, pairingCode: full.pairingCode, pairNote: full.pairNote, pairTo: full.pairTo, handled: full.handled || 0, activeChats: full.activeChats || 0 }
    : full;
  const leads = (!isPrivateForViewer && t.b2b && !t.b2b.error) ? { url: B2B_URL, email: t.b2b.email, password: t.b2b.password } : null;
  res.json({ tenant: publicTenant(t), status, private: isPrivateForViewer, ai: aiState(), leads });
});

app.patch("/api/tenants/:id", requireTenantAccess, (req, res) => {
  // המספר הזה הוא גם מספר הכניסה: חייב להיות תקין, ולא של עסק אחר.
  if (req.who.role === "tenant" && req.body?.ownerNumber !== undefined) {
    const d = intl(req.body.ownerNumber);
    if (!/^972\d{8,9}$/.test(d)) return res.status(400).json({ error: "המספר לא נראה תקין" });
    if (listTenants().some(x => x.id !== req.params.id && x.ownerNumber === d)) return res.status(409).json({ error: "המספר הזה כבר רשום בעסק אחר." });
  }
  const { contact, ...body } = req.body || {};
  if (req.who.role === "tenant") {
    if (body.name !== undefined && String(body.name).trim().length < 2) return res.status(400).json({ error: "כתבו את שם העסק" });
    // "הפרטים שלי": רק בעל החשבון משנה את השם והמייל שלו.
    if (contact !== undefined) {
      const name = String(contact?.name || "").trim(), email = String(contact?.email || "").trim();
      if (name.length < 2) return res.status(400).json({ error: "כתבו את השם שלכם" });
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return res.status(400).json({ error: "כתובת המייל לא נראית תקינה" });
      body.contact = { name, email };
    }
  }
  const before = getTenant(req.params.id), old = before?.contact?.email || "", oldTel = before?.ownerNumber;
  const t = updateTenant(req.params.id, body, { byAdmin: req.who.role === "admin" });
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  // המייל משמש גם לקוד הכניסה, ולכן מודיעים על שינוי שלו: בוואטסאפ ולמייל הקודם.
  if (MAIL_ON && body.contact && old && old !== body.contact.email) toCustomer({ ...getTenant(req.params.id), ownerNumber: oldTel, contact: { email: old } }, "המייל בחשבון שלכם ב-SMI הוחלף. מעכשיו גם קוד הכניסה יכול להישלח למייל החדש.\nאם זה לא אתם, כתבו מיד אל segevmkg@gmail.com", "המייל בחשבון הוחלף");
  res.json({ tenant: t });
});

// הלקוח מוחק את החשבון של עצמו. לא כשיש כסף פתוח: קודם מבטלים, וההחזר מגיע.
app.post("/api/tenants/:id/leave", requireTenantAccess, async (req, res) => {
  const t = getTenant(req.params.id), b = t?.billing;
  if (req.who.role !== "tenant") return res.status(403).json({ error: "רק בעל החשבון מוחק אותו כאן" });
  if (!b || t.adminOwned || t.ownerNumber === "972542306016" || ownerJid() === `${t.ownerNumber}@s.whatsapp.net`) return res.status(400).json({ error: `את החשבון הזה מוחקים בפנייה אל ${SUPPORT}` });
  if (String(req.body?.confirm || "").trim() !== "מחיקה") return res.status(400).json({ error: "כדי למחוק כותבים את המילה: מחיקה" });
  if (t.grow) await autopay.settle(t.id).catch(e => console.error("[grow]", e.message));
  if (!b.canceled && (b.paidUntil > Date.now() || b.via === "card" || b.claimedAt)) return res.status(409).json({ error: "יש כאן מנוי או תשלום פתוח. קודם מבטלים ב״מנוי ותשלומים״, כדי שתקבלו את ההחזר." });
  if (t.grow?.pays.some(p => !p.done && Date.now() - p.at < 30 * 60 * 1000)) return res.status(409).json({ error: "פתחתם דף תשלום לפני כמה דקות. נסו למחוק שוב בעוד חצי שעה." });
  if ((b.canceled && (b.canceled.refund || b.canceled.card || b.claimedAt) && !b.canceled.refunded) || b.todo || autopay.openMoney(t)) return res.status(409).json({ error: "הביטול או ההחזר עוד בטיפול. אחרי שיסתיימו אפשר למחוק." });
  await dropSession(t.id);
  removeTenant(t.id);
  clearSession(res);
  res.json({ ok: true });
  console.log(`[leave] החשבון ${t.id} נמחק לבקשת הלקוח`);
  tellKety(`${t.name} מחק את החשבון שלו. אין מה לעשות.`);
  if (!t.test) toCustomer(t, `היי ${t.contact?.name || ""}, כאן סמי. החשבון של ${t.name} נמחק, והוואטסאפ נותק ממני.`, "החשבון נמחק");
});

app.post("/api/tenants/:id/disconnect", requireTenantAccess, requireApproved, async (req, res) => {
  if (!getTenant(req.params.id)) return res.status(404).json({ error: "החיבור לא נמצא" });
  if (getTenant(req.params.id).test) return res.status(400).json({ error: "בחשבון בדיקה אין חיבור לוואטסאפ" });
  const s = getSession(req.params.id) || await startSession(req.params.id);
  s.disconnect().catch(e => console.error(`[${req.params.id}] disconnect:`, e.message));
  res.json({ ok: true });
});

app.post("/api/tenants/:id/pair", requireTenantAccess, requireApproved, async (req, res) => {
  const s = getSession(req.params.id);
  if (!s) return res.status(404).json({ error: "החיבור לא נמצא" });
  try { res.json({ code: await s.pairingCode(req.body?.phone) }); }
  catch (e) {
    console.log(`[${req.params.id}] קוד חיבור לא נוצר (${s.state.status}): ${String(e.message || "").replace(/\d[\d-]{6,}(?=\d{3})/g, "…")}`);
    res.status(400).json({ error: e.message || "לא הצלחתי ליצור קוד, נסי שוב" });
  }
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
  if (t.billing && req.who.role !== "admin" && (blockReason(t) || !mayTry(t.id))) return res.status(403).json({ error: blockReason(t) || "יצרתם הרבה טיוטות היום. אפשר להמשיך מחר." });
  const p = sanitizeProfile(req.body?.profile || {}, t.profile);
  if (!(p.about || "").trim() && !(p.businessType || "").trim()) {
    return res.status(400).json({ error: "קודם כתבי במשפט-שניים מה העסק עושה (או את סוג העסק)" });
  }
  res.json(await generateDraft(p));
});

// "בדיקת תשובה": מקלידים הודעה כמו לקוח/ה ורואים מה הבוט יענה — בלי לשלוח בוואטסאפ.
// אפשר לבדוק גם טיוטה של פרופיל לפני שמירה. כל בדיקה מתחילה שיחה חדשה ולא נשמרת.
const previewChats = new Map();
// בדיקות וטיוטות עולות כסף ולא נספרות בגבול השימוש, ולכן יש להן מכסה יומית לכל לקוח.
const TRY_PER_DAY = Number(process.env.TRY_PER_DAY || 40), tries = new Map();
function mayTry(id, day = new Date().toDateString()) {
  const r = tries.get(id)?.day === day ? tries.get(id) : { day, n: 0 };
  tries.set(id, r);
  return ++r.n <= TRY_PER_DAY;
}
app.post("/api/tenants/:id/preview", requireTenantAccess, requireApproved, async (req, res) => {
  const t = getTenant(req.params.id);
  if (!t) return res.status(404).json({ error: "החיבור לא נמצא" });
  const text = String(req.body?.text || "").trim().slice(0, 1000);
  if (!text) return res.status(400).json({ error: "כתבי הודעה לבדיקה" });
  const profile = req.body?.profile ? sanitizeProfile(req.body.profile, t.profile) : t.profile;
  const why = blockReason(t);
  if (why && req.who.role !== "admin") return res.status(403).json({ error: `${why}, ולכן אי אפשר לבדוק תשובות כרגע.` });
  if (t.billing && req.who.role !== "admin" && !mayTry(t.id)) return res.status(429).json({ error: "בדקתם הרבה תשובות היום. אפשר להמשיך מחר." });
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
  const b = getTenant(req.params.id)?.billing;
  if (!getTenant(req.params.id)) return res.status(404).json({ error: "החיבור לא נמצא" });
  if ((b?.via === "card" && !b.canceled) || (b?.canceled?.card && !b.canceled.refunded) || b?.todo?.stop === "all" || autopay.openMoney(getTenant(req.params.id))) return res.status(409).json({ error: "ללקוח יש הוראת קבע פעילה. קודם מבטלים את המנוי, אחרת הוא ימשיך להיות מחויב." });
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

app.use((req, res) => {
  res.status(404);
  if (req.method === "GET" && !req.path.startsWith("/api/") && req.accepts(["json", "html"]) === "html") return sendHtml(res, notFound({ nonce: res.locals.nonce }));
  res.json({ error: "לא נמצא" });
});

// בקשה פגומה: תשובה קצרה, בלי פרטים פנימיים.
app.use((err, _req, res, _next) => {
  const code = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (code === 500) console.error("[server] שגיאה בבקשה:", err.message);
  if (!res.headersSent) res.status(code).json({ error: code === 413 ? "הקובץ גדול מדי" : "בקשה לא תקינה" });
});

app.listen(PORT, () => {
  console.log(`[server] פועל על פורט ${PORT}`);
  // קודם מפנים מקום בדיסק (אם צריך), ורק אז מתחברים לוואטסאפ.
  noteReconnect({ dir: DATA_DIR });
  // קישור בדיקת תשלום שאני יוצר מבחוץ: MAKE_TEST="<48 תווים>" → /try/<אותו מפתח>. נוצר פעם אחת לכל ערך.
  try {
    const mk = String(process.env.MAKE_TEST || "").trim(), mark = path.join(DATA_DIR, "_make_test");
    let done = ""; try { done = fs.readFileSync(mark, "utf8"); } catch { /* first time */ }
    if (/^[a-f0-9]{48}$/.test(mk) && done !== crypto.createHash("sha256").update(mk).digest("hex")) {
      createTest(BOT_PLAN, Date.now(), mk);
      fs.writeFileSync(mark, crypto.createHash("sha256").update(mk).digest("hex"));
      console.log("[test] נוצר קישור בדיקת תשלום חד-פעמי (24 שעות)");
    }
  } catch (e) { console.error("[test]", e.message); }
  startJanitor(DATA_DIR, { alert: (text) => Promise.resolve().then(() => notifyOwner({ text, voice: false })).catch(() => {}) });
  const created = ensureDefaultTenant();
  if (created) console.log(`[server] נוצר חיבור ראשון: ${created.tenant.name} (${created.tenant.id})`);
  for (const t of listTenants()) {
    // אבחון (בלי תוכן): איזה סוג תשובות מוגדר לכל חיבור, וכמה מידע עסקי יש בו
    const p = t.profile || {};
    console.log(`[server] חיבור ${t.id}: ${t.name} | סוג: ${p.kind} | עסק: ${p.businessName || "-"} | תיאור: ${(p.about || "").length} תווים | שירותים: ${(p.services || "").length} | שאלות ותשובות: ${(p.faq || []).length} | קישור קביעה: ${p.bookingLink ? "יש" : "אין"}`);
    if (t.approved === false || t.test) continue; // ממתין לאישור — לא מתחברים לוואטסאפ
    startSession(t.id).catch(e => console.error(`[${t.id}] start:`, e.message));
  }
  scheduleCatchup();
  diagnoseOpenAI();
  diagnoseClaude();
  startWatchdog();
  startTaskScheduler((text) => notifyOwner({ text, voice: false }));
});
