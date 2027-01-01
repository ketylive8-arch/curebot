// ============================================================
//  חיבור וואטסאפ אחד (QR, כמו וואטסאפ-ווב) — מופע נפרד לכל משתמש/ת במערכת.
//  כל חיבור מחזיק: סוקט משלו, פרטי התחברות בתיקייה משלו בדיסק הקבוע,
//  ו"מוח" משלו (זיכרון שיחות, השהיות, לידים). שני חיבורים לא מתערבבים לעולם.
// ============================================================
import baileys, { DisconnectReason, useMultiFileAuthState, fetchLatestBaileysVersion, generateMessageIDV2, proto, jidNormalizedUser, downloadMediaMessage } from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import pino from "pino";
import QRCode from "qrcode";
import fs from "fs";
import path from "path";
import crypto from "node:crypto";
import { pinoSafe } from "./logsafe.js";
import { createBrain } from "./brain.js";
import { transcribe } from "./transcribe.js";
import { supervisorEnabled, forwardToSupervisor } from "./supervisor.js";
import { taskCommand } from "./tasks.js";
import { T as TASKS } from "./taskRuntime.js";
import { speak } from "./notify.js";
import { handleCommand, ownerContext, OWNER_SYSTEM, ownerSystemFor, localManageReply } from "./owner.js";
import { clinicCommand, clinicOn, clinicOff, clinicState, clinicMarkTold, CLINIC_REPLY, CLINIC_CRISIS_LINE, CRISIS_RE } from "./clinic.js";
import { classifyMessage } from "./classify.js";
import { blockReason } from "./billing.js";
import { addReply, startTrial, holdTrial, getTenant, listTenants, authDirOf, hubspotToken, setHubspotError, crmConfig, setCrmError } from "./tenants.js";
import { createCrm } from "./crm.js";
import { createHubspot } from "./hubspot.js";
import { CALENDLY as CALENDLY_LINK } from "./prompt.js";
import { captureMessages, loadRecent, pickCatchupTargets, dropRecent } from "./catchup.js";
import { OUTREACH_TENANT, DAILY_CAP, OPTOUT_RE, loadOutreach, saveOutreach, fetchB2BLeads, pickOutreach, sentToday } from "./outreach.js";
import { loadFollowups, saveFollowups, goodHour, followupText, FOLLOWUP_MS, NUDGE_MS, nudgeText } from "./followup.js";

// Baileys 6.7.x הוא CommonJS; תחת ESM ה-default עלול להגיע עטוף.
const makeWASocket = baileys.default || baileys;
// חייב להיות ייבוא בשם: תחת ESM הפונקציה לא קיימת על ה-default (זה מה ששבר את כל השליחות).
const genId = generateMessageIDV2;
if (typeof genId !== "function") throw new Error("generateMessageIDV2 missing from Baileys");
const log = pino({ level: "warn", hooks: { logMethod(args, method) { return method.apply(this, pinoSafe(args)); } } });
// לוגר לכל חיבור: כשוואטסאפ לא מוצאת מפתח לפענוח רשימת אנשי הקשר — תופסים את מזהה המפתח
// ומבקשים אותו מהטלפון (כמו שוואטסאפ ווב עושה). כך ספר הטלפונים נטען בלי שום פעולה מצד הבעלים.
function sessionLogger(onMissingKey) {
  return pino({
    level: "warn",
    hooks: {
      logMethod(args, method) {
        try {
          const blob = args.map(a => (typeof a === "string" ? a : JSON.stringify(a))).join(" ");
          const m = blob.match(/failed to find key \\?"([A-Za-z0-9+/=]+)\\?"/);
          if (m) onMissingKey(m[1]);
        } catch { /* ignore */ }
        return method.apply(this, pinoSafe(args));
      }
    }
  });
}

// רשימות כלליות מהגדרות השרת (מופרדות בפסיקים): חסימה = בוטים/אוטומציות שלא עונים להם,
// היתר = מספרים שעונים להם תמיד (גם אם שמורים באנשי הקשר) — שימושי לבדיקות.
const digitsSet = (v) => new Set(String(v || "").split(",").map(s => s.replace(/\D/g, "")).filter(Boolean));
const BLOCKLIST = digitsSet(process.env.BLOCKLIST);
const ALLOWLIST = digitsSet(process.env.ALLOWLIST);
// קידומות מדינה שלא עונים להן בכלל (ברירת מחדל: +1 — סוכנים ואוטומציות כמו Base44).
const BLOCK_PREFIXES = String(process.env.BLOCK_PREFIXES ?? "1").split(/[,\s]+/).map(x => x.replace(/\D/g, "")).filter(Boolean);

// השהיה "אנושית" לפני תשובה: תלויה באורך ובקצת אקראיות — לא תשובה מיידית כמו בוט.
const shortDelay = (text) => Math.min(6500, 1800 + text.length * 22 + Math.random() * 1500) * Number(process.env.DELAY_FACTOR ?? 1);

// ── הגנות מפני חסימה של וואטסאפ ──
// מחכים שהאדם יסיים לכתוב (כמה הודעות ברצף → תשובה אחת), מגבילים קצב לכל שיחה ובכלל,
// ועוצרים לולאה עם בוט אחר. אף פעם לא פונים ראשונים — רק עונים למי שכתב.
const DEBOUNCE_MS = Number(process.env.DEBOUNCE_MS ?? 12000); // מחכים שהאדם יסיים לכתוב (כמה הודעות ברצף = תשובה אחת)
const MAX_PER_CHAT_10MIN = Number(process.env.MAX_PER_CHAT_10MIN || 6);
const MAX_PER_HOUR = Number(process.env.MAX_PER_HOUR || 40);
// לקוחות של סמי: אדם אחד (או בוט אחר) לא יכול לגמור לעסק את כל השימוש ביום אחד.
const MAX_PER_CHAT_DAY = Number(process.env.MAX_PER_CHAT_DAY || 30);
// מזהי כל ההודעות שהבוטים של המערכת שלחו (מכל החיבורים). כשבוט של חיבור אחד שולח לחיבור
// אחר (התראה לבעלים, תשובה להודעת בדיקה) — הבוט שמקבל לא עונה לו. כך אין שיחת בוט-מול-בוט.
const BOT_SENT = new Set();
const COOLDOWN_REASON = "יותר מדי תשובות לאותה שיחה ב-10 דקות — הבוט עצר בה לשעה (הגנה מחסימה)";

// מאיפה הגיעה הפנייה: מודעה בפייסבוק/אינסטגרם (וואטסאפ מצרף להודעה את פרטי המודעה),
// קישור וואטסאפ (wa.me — מהאתר/לינקטרי), הטקסט המוכן של כפתורי האתר, או פנייה ישירה.
const SITE_PREFILL = /היי קטי! אשמח|ketysegev/;
export function leadSource(inner, text) {
  const ci = inner?.extendedTextMessage?.contextInfo || inner?.imageMessage?.contextInfo ||
    inner?.videoMessage?.contextInfo || inner?.messageContextInfo || {};
  const ad = ci.externalAdReply;
  const conv = String(ci.conversionSource || ci.entryPointConversionSource || "").toLowerCase();
  if (ad || /\bad\b|ctwa|fb_ads|ads/.test(conv)) {
    const blob = `${ad?.sourceUrl || ""} ${ad?.sourceType || ""} ${conv}`.toLowerCase();
    const where = /instagram|\big\b/.test(blob) ? "אינסטגרם" : /facebook|\bfb\b/.test(blob) ? "פייסבוק" : "פייסבוק/אינסטגרם";
    return { kind: "ad", label: `מודעה ב${where}${ad?.title ? ` · "${String(ad.title).slice(0, 40)}"` : ""}` };
  }
  if (SITE_PREFILL.test(text || "")) return { kind: "site", label: "כפתור באתר" };
  if (/click_to_chat|wa\.me|whatsapp_link|link/.test(conv)) return { kind: "link", label: "קישור וואטסאפ (אתר / לינקטרי / ביו)" };
  return { kind: "direct", label: "פנייה ישירה" };
}

/** מוריד אימוג'י/אייקונים ומסדר רווחים — הטקסט נשאר כמו שהוא. */
export function noEmoji(text) {
  const E = "[\\p{Extended_Pictographic}\\u{1F1E6}-\\u{1F1FF}\\u{FE0F}\\u{200D}\\u{20E3}]+";
  return String(text)
    // אימוג'י שהפריד בין שני משפטים ("שכתבת 💛 שמחה") → נקודה, כדי שהמשפטים לא יתחברו
    .replace(new RegExp(`(\\p{L})\\s*${E}\\s+(?=\\p{L})`, "gu"), "$1. ")
    .replace(new RegExp(E, "gu"), "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/ +\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const MANUAL_REASON = "השיחה נלקחה ידנית — הסוכן בחוץ ל-12 שעות";
// הפונה ממשיך לכתוב בשיחה שקטי לקחה, וקטי לא ענתה תוך זמן קצר — הודעה אחת: "העברתי לקטי, או לקבוע לבד"
const handoffWaitMs = () => Number(process.env.HANDOFF_WAIT_MS ?? 15 * 60 * 1000);

// קוד חיבור בלי תווים שמתבלבלים ביניהם בהקלדה (8/B, 5/S, 1/L, 2/Z, 6/G, 0/D/Q, U/V).
const CODE_CHARS = "3479ACEFHJKMNPRTWXY";
export const easyCode = () => Array.from({ length: 8 }, () => CODE_CHARS[crypto.randomInt(CODE_CHARS.length)]).join("");
/** האם הקוד שהוקלד בטלפון יכול להיות הקוד שלנו. קוד נכון תמיד עובר; קוד אחר נפסל בערך ב-3 מתוך 4 מקרים. */
export function codeMayMatch(code, wrapped) {
  const b = Buffer.from(wrapped), key = crypto.pbkdf2Sync(String(code), b.subarray(0, 32), 2 << 16, 32, "sha256");
  const pub = crypto.createDecipheriv("aes-256-ctr", key, b.subarray(32, 48)).update(b.subarray(48, 80));
  if (pub[31] & 128) return false;
  const P = (1n << 255n) - 19n, x = BigInt("0x" + Buffer.from(pub).reverse().toString("hex"));
  let r = 1n, y = (x * x % P * x + 486662n * x % P * x + x) % P;
  for (let e = (P - 1n) / 2n; e; e >>= 1n) { if (e & 1n) r = r * y % P; y = y * y % P; }
  return r !== P - 1n;
}

export class WaSession {
  constructor(tenantId) {
    this.id = tenantId;
    this.brain = createBrain(() => getTenant(this.id)?.profile || null);
    this.sock = null;
    this.reconnectAttempts = 0;
    this.stopped = false;
    this.state = { status: "starting", qrDataUrl: null, me: null, lastEvent: "מתחיל…", handled: 0 };
    this.savedContacts = new Set();
    this.msgStore = new Map();   // לבקשות retry של וואטסאפ
    this.fromMeTexts = new Map();  // נוסח הודעה שנשלחה מהטלפון → באילו צ'אטים (לזיהוי הודעות אוטומטיות)
    this.autoPaused = new Map();   // נוסח → צ'אטים שהוצאו בגללו (משוחררים אם יתברר שהוא אוטומטי)
    this.lastIn = new Map();       // שיחה → מתי הגיעה ממנה ההודעה האחרונה (לזיהוי הודעה אוטומטית שנשלחת מיד)
    this.autoTexts = this.loadAutoTexts(); // נוסחים שזוהו כהודעות אוטומטיות של וואטסאפ ביזנס (נשמר בדיסק)
    this.sentIds = new Set();    // הודעות שהבוט עצמו שלח — כדי לזהות כשקטי עונה ידנית
    this.lastReadable = new Map(); // jid → מתי הגיעה הודעה שפוענחה (להודעות שלא פוענחו)
    this.lastManual = new Map();   // שיחה → מתי בעל/ת החיבור ענו בעצמם לאחרונה
    this.handoffs = new Map();     // שיחה → מתי נשלחה "העברתי לקטי / אפשר לקבוע לבד" (פעם אחת בחלון)
    this.askedOwner = new Map();   // שיחה → מתי שאלנו את בעל/ת העסק על שאלה בלי תשובה
    this.nudged = new Map();       // jid → מתי ענינו לתמונה בלי מילים (פעם בשעה לכל היותר)
    this.leads = new Map();        // פניות אחרונות: מי, מאיפה, מה קרה — בזיכרון בלבד, 48 שעות
    this.pending = new Map();      // הודעות שמחכות שהאדם יסיים לכתוב
    this.dayTimes = new Map(); this.dayTold = new Map(); // שיחה → תשובות ביממה (לקוחות של סמי)
    this.replyTimes = new Map();   // שיחה → זמני התשובות (הגבלת קצב לשיחה)
    this.hourly = [];              // זמני כל התשובות בשעה האחרונה
    this.cooldown = new Map();     // שיחה → עד מתי הבוט עוצר בה (אחרי הצפה/לולאה)
    this.followups = loadFollowups(tenantId); // שיחה → תזכורת אחרי שבוע (נשמר בדיסק)
    this.hub = createHubspot(tenantId, () => hubspotToken(tenantId), (err) => setHubspotError(tenantId, err)); // לידים ל-HubSpot
    this.crm = createCrm(tenantId, () => crmConfig(tenantId), (err) => setCrmError(tenantId, err)); // לידים ל-CRM נוסף
  }

  get tenant() { return getTenant(this.id); }

  remember(m) {
    if (m?.key?.id && m.message) {
      this.msgStore.set(m.key.id, m.message);
      if (this.msgStore.size > 1000) this.msgStore.delete(this.msgStore.keys().next().value);
    }
  }
  markSent(id) {
    if (!id) return;
    this.sentIds.add(id);
    if (this.sentIds.size > 2000) this.sentIds.delete(this.sentIds.values().next().value);
    BOT_SENT.add(id);
    if (BOT_SENT.size > 5000) BOT_SENT.delete(BOT_SENT.values().next().value);
  }
  /** שליחה עם מזהה שאנחנו יוצרים מראש — כך ההד של ההודעה לא ייחשב כ"תשובה ידנית" */
  async send(to, payload) {
    const messageId = genId(this.sock.user?.id);
    this.markSent(messageId);
    await this.sock.sendMessage(to, payload, { messageId });
  }
  registerContacts(contacts) {
    if (!Array.isArray(contacts)) return;
    // רק אנשי קשר מספר הטלפונים (שם מלא שנשמר בטלפון). שם שמגיע מסנכרון היסטוריית צ'אטים
    // הוא לרוב השם שהפונה בחר לעצמו — לא אומר שהוא שמור, ולכן לא נספר כאן.
    const before = this.savedContacts.size;
    for (const c of contacts) {
      if (!c?.id || !c.name) continue;
      for (const j of [c.id, c.lid, c.phoneNumber]) if (typeof j === "string" && /@(s\.whatsapp\.net|lid)$/.test(j)) this.savedContacts.add(j);
    }
    if (this.savedContacts.size !== before) this.saveContacts();
  }
  // וואטסאפ שולחת את ספר הטלפונים רק בחיבור הראשון — לכן שומרים אותו בדיסק,
  // אחרת אחרי כל הפעלה מחדש הבוט "שוכח" מי שמור ועונה לאנשי הקשר.
  autoTextsFile() { return path.join(path.dirname(authDirOf(this.id)), "_auto_texts.json"); }
  loadAutoTexts() { try { return new Set(JSON.parse(fs.readFileSync(this.autoTextsFile(), "utf8"))); } catch { return new Set(); } }
  rememberAutoText(sig) {
    if (!sig || this.autoTexts.has(sig)) return;
    this.autoTexts.add(sig);
    if (this.autoTexts.size > 50) this.autoTexts.delete(this.autoTexts.values().next().value);
    try { fs.mkdirSync(path.dirname(this.autoTextsFile()), { recursive: true }); fs.writeFileSync(this.autoTextsFile(), JSON.stringify([...this.autoTexts])); } catch { /* ignore */ }
  }
  contactsFile() { return path.join(authDirOf(this.id), "_saved_contacts.json"); }
  loadContacts() {
    try { for (const j of JSON.parse(fs.readFileSync(this.contactsFile(), "utf8"))) this.savedContacts.add(j); } catch { /* אין עדיין */ }
  }
  saveContacts() {
    clearTimeout(this._saveT);
    this._saveT = setTimeout(() => {
      try { fs.writeFileSync(this.contactsFile(), JSON.stringify([...this.savedContacts])); } catch { /* ignore */ }
    }, 2000);
  }
  /** מבקש מהטלפון הראשי את מפתח ההצפנה של רשימת אנשי הקשר (פעם בשעה לכל מפתח). */
  async requestAppStateKey(keyB64) {
    const sock = this.sock;
    if (!sock?.user?.id || !keyB64) return;
    this._keyReq = this._keyReq || new Map();
    if (Date.now() - (this._keyReq.get(keyB64) || 0) < 3600 * 1000) return;
    this._keyReq.set(keyB64, Date.now());
    try {
      const meJid = jidNormalizedUser(sock.user.id);
      await sock.relayMessage(meJid, {
        protocolMessage: {
          type: proto.Message.ProtocolMessage.Type.APP_STATE_SYNC_KEY_REQUEST,
          appStateSyncKeyRequest: { keyIds: [{ keyId: Buffer.from(keyB64, "base64") }] }
        }
      }, {
        additionalAttributes: { category: "peer", push_priority: "high_force" },
        additionalNodes: [{ tag: "meta", attrs: { appdata: "default" } }]
      });
      console.log(`[${this.id}] ביקשתי מהטלפון את מפתח רשימת אנשי הקשר`);
      // כשהמפתח מגיע, הספרייה מסנכרנת מחדש לבד; בודקים אחרי דקה כמה נטענו.
      setTimeout(() => console.log(`[${this.id}] אנשי קשר שמורים כרגע: ${this.savedContacts.size}`), 60000);
    } catch (e) { console.error(`[${this.id}] בקשת מפתח אנשי קשר נכשלה:`, e.message); }
  }
  /** פעם אחת: מבקשים מוואטסאפ מחדש את כל ספר הטלפונים (אם עוד לא שמור אצלנו). */
  async fetchContactsOnce(sock) {
    const marker = path.join(authDirOf(this.id), "_contacts_synced");
    if (fs.existsSync(marker) && this.savedContacts.size) return;
    try {
      await sock.authState?.keys?.set?.({ "app-state-sync-version": { critical_unblock_low: null } });
      await sock.resyncAppState(["critical_unblock_low"], true);
      fs.writeFileSync(marker, String(Date.now()));
      console.log(`[${this.id}] ספר הטלפונים נטען: ${this.savedContacts.size} כתובות של אנשי קשר`);
    } catch (e) { console.error(`[${this.id}] טעינת אנשי קשר נכשלה:`, e.message); }
  }


  closeSocket() {
    if (!this.sock) return;
    try { this.sock.ev.removeAllListeners(); } catch { /* ignore */ }
    try { this.sock.ws?.close?.(); } catch { /* ignore */ }
    try { this.sock.end?.(undefined); } catch { /* ignore */ }
    this.sock = null;
  }

  async start() {
    this.stopped = false;
    clearTimeout(this.retryTimer); // פתיחה חדשה מבטלת ניסיון ישן שמחכה, אחרת הוא היה סוגר את חלון החיבור באמצע
    this.closeSocket();
    if (!this.fuTimer) {
      this.fuTimer = setInterval(() => this.runFollowups().catch(e => console.error(`[${this.id}] תזכורות:`, e.message)), 15 * 60 * 1000);
      this.fuTimer.unref?.();
    }
    const dir = authDirOf(this.id);
    fs.mkdirSync(dir, { recursive: true });
    const { state: auth, saveCreds } = await useMultiFileAuthState(dir);
    this.loadContacts();
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
      version, auth, logger: sessionLogger((k) => this.requestAppStateKey(k)), printQRInTerminal: false,
      markOnlineOnConnect: false, syncFullHistory: false,
      qrTimeout: 60_000, // כל קוד QR חי דקה (6 קודים = כ-6 דקות לחלון), כדי שיהיה זמן לסרוק או להקליד קוד חיבור
      getMessage: async (key) => (key?.id && this.msgStore.get(key.id)) || undefined
    });
    this.sock = sock;
    if (!auth.creds.account) { this.freshLink = true; this.traceLink(sock); } // נשאר דלוק גם אחרי ההפעלה מחדש שוואטסאפ דורשת בסוף הקישור

    sock.ev.on("creds.update", saveCreds);
    sock.ev.on("contacts.set", ({ contacts }) => this.registerContacts(contacts));
    sock.ev.on("contacts.upsert", (c) => this.registerContacts(c));
    sock.ev.on("contacts.update", (c) => this.registerContacts(c));
    // ההודעות של הימים האחרונים שוואטסאפ שולח בזמן הקישור — נשמרות להודעת המשך לפונים שלא נענו.
    sock.ev.on("messaging-history.set", ({ messages, syncType }) => {
      if (this.wrongNumber(sock.user?.id?.split(":")[0], false) || this.state.status === "wrong") return;
      const n = captureMessages(this.id, messages);
      if (n) console.log(`[${this.id}] היסטוריה מהטלפון: ${n} הודעות פרטיות מהימים האחרונים נשמרו (סוג ${syncType ?? "?"})`);
    });
    // לא נרשמים אנשי קשר מ-messaging-history.set: בגרסה 7 כל צ'אט שם נראה כמו "איש קשר עם שם",
    // וזה גרם לבוט לדלג על פונים חדשים (…110, …951, …783 ב-16.11).

    sock.ev.on("connection.update", async (u) => {
      if (sock !== this.sock) return; // אירוע מסוקט ישן
      const { connection, lastDisconnect, qr } = u;
      if (qr) {
        if (this.state.status !== "qr") { console.log(`[${this.id}] קוד QR מוכן לסריקה`); this.qrSince = Date.now(); }
        this.state.status = "qr";
        this.state.qrDataUrl = await QRCode.toDataURL(qr, { margin: 2, width: 360, color: { dark: "#1D1D1F", light: "#FFFFFF" } });
        this.state.lastEvent = "ממתין לסריקה";
      }
      if (connection === "open") {
        const fresh = !!this.freshLink; this.freshLink = false;
        this.state.status = "connected";
        this.state.qrDataUrl = null;
        this.state.pairingCode = null;
        this.state.pairNote = "";
        this.state.me = sock.user?.id?.split(":")[0] || null;
        this.reconnectAttempts = 0; this.loginFails = 0; this.downSince = 0; this.downAlertAt = 0;
        if (this.wrongNumber(this.state.me, fresh)) {
          // וואטסאפ של מספר אחר נסרק לתוך העסק הזה: לא עונים, לא שומרים הודעות, והמסך מבקש להחליף.
          this.state.status = "wrong";
          this.state.lastEvent = "חובר מספר של עסק אחר";
          console.log(`[${this.id}] חובר מספר לא נכון (…${String(this.state.me).slice(-3)}) — לא עונה עד שיוחלף`);
          return;
        }
        this.state.lastEvent = "מחובר ועונה";
        this.reconnectAttempts = 0;
        this.loginFails = 0;
        this.everConnected = true;
        if (fresh && !this.tenant?.adminOwned) dropRecent(this.id); // טלפון חדש: שאריות של טלפון קודם לא נשארות בחשבון
        this.markLinked(fresh);
        this.downSince = 0;
        console.log(`[${this.id}] מחובר (…${String(this.state.me || "").slice(-3)})`);
        setTimeout(() => { if (sock === this.sock) this.fetchContactsOnce(sock); }, 15000);
        // בדיקת שליחה אמיתית (רק כשמוגדר SELFTEST_TO): הודעה אחת לצ'אט "אני" של החיבור הראשי,
        // פעם אחת להפעלה — מוכיחה בשטח שהשליחה עובדת, בלי לפנות לאף אדם אחר.
        const selfTo = String(process.env.SELFTEST_TO || "").replace(/\D/g, "");
        if (selfTo && !this.selfTested && this.tenant?.adminOwned && selfTo === this.state.me) {
          this.selfTested = true;
          setTimeout(async () => {
            try {
              await this.send(`${selfTo}@s.whatsapp.net`, { text: "✅ בדיקה: הבוט מחובר ויודע לשלוח. (הודעה אוטומטית חד-פעמית — אפשר למחוק)" });
              console.log(`[${this.id}] ✅ בדיקת שליחה הצליחה`);
            } catch (e) { console.error(`[${this.id}] ❌ בדיקת שליחה נכשלה:`, e.message); }
          }, 5000);
        }
        // הודעה חד-פעמית בשם בעל/ת המספר: SEND_ONCE="<מהמספר>|<למספר>|<טקסט>". נשלחת פעם אחת לכל ערך,
        // והבוט לא מתערב בשיחה הזו 12 שעות (בעל/ת העסק ממשיכים בעצמם).
        // הצעת מחיר: SEND_OFFER באותו פורמט — נשלחת בצפייה חד-פעמית, עם שורת תוקף של 14 יום.
        // שתיהן נשלחות רק בשעות סבירות (8:00-21:00 שעון ישראל); מחוץ לזה מחכות לבוקר.
        this.scheduleOwnerSend(sock, "SEND_ONCE", "_send_once", false);
        this.scheduleOwnerSend(sock, "SEND_OFFER", "_send_offer", true);
        // הודעת טסט חד-פעמית ממספר מחובר למספר אחר: TEST_SEND="<מהמספר>:<למספר>" (למשל 972542306016:972543032349).
        // נשלחת פעם אחת בלבד לכל ערך (נשמר בדיסק), כדי שלא תחזור בכל הפעלה מחדש.
        const [tsFrom, tsTo] = String(process.env.TEST_SEND || "").split(":").map(x => x.replace(/\D/g, ""));
        if (tsFrom && tsTo && tsFrom === this.state.me && !this.testSent) {
          this.testSent = true;
          const mark = path.join(path.dirname(authDirOf(this.id)), "_test_sent");
          let done = ""; try { done = fs.readFileSync(mark, "utf8"); } catch { /* first time */ }
          if (done !== `${tsFrom}:${tsTo}`) {
            setTimeout(async () => {
              if (sock !== this.sock) { this.testSent = false; return; }
              try {
                await this.send(`${tsTo}@s.whatsapp.net`, { text: `✅ הודעת טסט מ"${this.tenant?.name || "החיבור"}" (0${tsFrom.slice(3)}): הבוט מחובר ויודע לשלוח.` });
                fs.writeFileSync(mark, `${tsFrom}:${tsTo}`);
                console.log(`[${this.id}] ✅ הודעת טסט נשלחה ל…${tsTo.slice(-3)}`);
              } catch (e) { this.testSent = false; console.error(`[${this.id}] ❌ הודעת טסט נכשלה:`, e.message); }
            }, 8000);
          }
        }
      }
      if (connection === "close") {
        const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
        const wasQr = this.state.status === "qr";
        if (wasQr) this.state.pairingCode = null; // החלון נסגר — קוד החיבור הקודם כבר לא תקף
        // פרטי התחברות ישנים שוואטסאפ כבר לא מקבל: כל ניסיון נגמר בפסק זמן (408) בלי להתחבר ובלי QR.
        // אחרי 4 ניסיונות כאלה ברצף (כ-12 דקות) — מתחילים חיבור נקי, כדי שיופיעו QR וקוד חיבור במסך.
        this.loginFails = (!wasQr && code === 408) ? (this.loginFails || 0) + 1 : 0;
        const staleCreds = this.loginFails >= 4;
        if (staleCreds) { this.loginFails = 0; console.log(`[${this.id}] פרטי ההתחברות לא מתקבלים יותר — מכין QR חדש לחיבור מחדש`); }
        const loggedOut = code === DisconnectReason.loggedOut || staleCreds;
        this.state.status = "disconnected";
        this.state.me = loggedOut ? null : this.state.me;
        this.state.lastEvent = loggedOut ? "המכשיר נותק מוואטסאפ — יוצר קוד QR חדש" : "החיבור נפל לרגע — מתחבר מחדש";
        this.downSince = this.downSince || Date.now();
        if (loggedOut && auth.creds.account) this.loggedOutAt = Date.now(); // קישור ראשון שנכשל הוא לא ניתוק
        console.log(`[${this.id}] ${this.state.lastEvent} (קוד ${code}${wasQr ? ", במצב סריקה" : ""}) ${String(lastDisconnect?.error?.message || "").slice(0, 120)}`);
        if (this.stopped) return;
        if (loggedOut) {
          // פרטי ההתחברות כבר לא תקפים — מוחקים ומתחילים חיבור חדש (QR חדש), אוטומטית.
          try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* ignore */ }
          this.retryTimer = setTimeout(() => this.start().catch(e => console.error(`[${this.id}]`, e.message)), 1500);
          return;
        }
        // בזמן קישור לא ממתינים: אחרי הקלדת הקוד הטלפון מחכה לשרת, וכשחלון נסגר צריך קוד חדש מיד.
        const linking = code === DisconnectReason.restartRequired || (wasQr && Date.now() - (this.qrSince || 0) > 20_000);
        this.reconnectAttempts = linking ? 0 : this.reconnectAttempts + 1;
        const wait = linking ? 500 : Math.min(30000, 2000 * this.reconnectAttempts);
        this.retryTimer = setTimeout(() => this.start().catch(e => console.error(`[${this.id}]`, e.message)), wait);
      }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (this.state.status === "wrong") return;
      if (type === "notify") captureMessages(this.id, messages);
      for (const m of messages) {
        this.remember(m);
        try {
          if (m.key?.fromMe) {
            if (type === "notify" && this.isFresh(m)) {
              // הצ'אט "הודעה לעצמי" = ערוץ הפקודות של בעל/ת המספר לבוט
              // קטי: "בהודעה לעצמי — אל תענה לי שם". הבוט שותק בצ'אט הזה (פקודות רק אם SELF_COMMANDS=1).
              if (this.isSelfChat(m.key.remoteJid)) { if (process.env.SELF_COMMANDS === "1") await this.handleSelfCommand(m); }
              else {
                // מחכים 2.5 שניות: הודעה אוטומטית של וואטסאפ ביזנס יכולה להגיע לשרת לפני ההודעה של הפונה
                const at = Date.now();
                setTimeout(() => { try { this.noteManualReply(m, at); } catch (e) { console.error(`[${this.id}]`, e.message); } }, Number(process.env.MANUAL_CHECK_MS ?? 2500));
              }
            }
            continue;
          }
          if (this.isSelfChat(m.key?.remoteJid) || this.isSelfChat(m.key?.remoteJidAlt)) continue; // הצ'אט עם עצמי — לעולם לא עונים בו
          if (type === "notify") {
            const now = Date.now();
            for (const k of [m.key?.remoteJid, m.key?.remoteJidAlt, m.key?.senderPn]) if (typeof k === "string") this.lastIn.set(k, now);
            if (this.lastIn.size > 2000) this.lastIn.delete(this.lastIn.keys().next().value);
            await this.handleMessage(m);
          }
        } catch (e) {
          console.error(`[${this.id}] שגיאה בטיפול בהודעה:`, e.message);
        }
      }
    });
    return sock;
  }

  /** מעדכן את "פניות אחרונות" (בזיכרון בלבד). status: answered | unreadable | skipped | waiting */
  trackLead(key, phone, patch) {
    const now = Date.now();
    for (const [k, v] of this.leads) if (now - v.lastAt > 48 * 3600 * 1000) this.leads.delete(k);
    const l = this.leads.get(key) || { from: phone, firstAt: now, count: 0, source: null };
    Object.assign(l, patch, { lastAt: now, key });
    if (patch.count) l.count = (this.leads.get(key)?.count || 0) + 1;
    if (patch.source && (!l.source || patch.source.kind === "ad")) l.source = patch.source;
    this.leads.set(key, l);
    if (this.leads.size > 100) this.leads.delete(this.leads.keys().next().value);
  }

  /** השיחה עצמה, לבעל/ת העסק בלבד: 10 ההודעות האחרונות, בזיכרון, עד 48 שעות. */
  addTalk(key, ...lines) {
    const l = this.leads.get(key);
    if (l) l.talk = [...(l.talk || []), ...lines.map(([me, text]) => ({ me, text: String(text).slice(0, 1500), at: Date.now() }))].slice(-10);
  }

  /** הודעה "טרייה" (מהדקות האחרונות) — לא היסטוריה שמסונכרנת אחרי חיבור. */
  isFresh(m, maxSec = 180) {
    const ts = Number(m.messageTimestamp?.low ?? m.messageTimestamp ?? 0);
    return ts > 0 && Date.now() / 1000 - ts < maxSec;
  }

  /** קטי/המשתמש ענו בעצמם בשיחה? הבוט יוצא מהשיחה הזו ל-12 שעות. */
  noteManualReply(m, at = Date.now()) {
    const jid = m.key?.remoteJid || "";
    if (!jid || jid.endsWith("@g.us") || jid.includes("broadcast") || jid.endsWith("@newsletter")) return;
    if (this.sentIds.has(m.key.id)) return;          // זו הודעה שהבוט שלח
    if (this.state.me && jid.startsWith(this.state.me)) return; // צ'אט עם עצמי
    // אימוג'י-תגובה (❤️ על הודעה), עריכה/מחיקה והודעות מערכת — זו לא תשובה. רק הודעה אמיתית מוציאה את הבוט.
    const kinds = Object.keys(m.message || {}).filter(k => k !== "messageContextInfo");
    const NOT_A_REPLY = ["reactionMessage", "protocolMessage", "senderKeyDistributionMessage", "pollUpdateMessage", "keepInChatMessage", "pinInChatMessage", "encReactionMessage"];
    if (!kinds.length || kinds.every(k => NOT_A_REPLY.includes(k))) return;
    const altJid = typeof m.key?.remoteJidAlt === "string" && /@(s\.whatsapp\.net|lid)$/.test(m.key.remoteJidAlt) && m.key.remoteJidAlt !== jid ? m.key.remoteJidAlt : null;
    const pn = [jid, altJid].find(x => x?.endsWith("@s.whatsapp.net")) || jid;
    const tail = `…${pn.split("@")[0].slice(-3)}`;

    // הודעה אוטומטית מהטלפון (הודעת פתיחה / "לא זמינה" של וואטסאפ ביזנס, תשובה מהירה קבועה):
    // אותו נוסח בדיוק שנשלח לכמה צ'אטים שונים = לא קטי שעונה אישית. לא מוציאה את הבוט,
    // ומחזירה את הבוט לשיחות שהנוסח הזה כבר הוציא אותו מהן.
    const inner = m.message?.ephemeralMessage?.message || m.message || {};
    const txt = String(inner.conversation || inner.extendedTextMessage?.text || inner.imageMessage?.caption || "").replace(/\s+/g, " ").trim();
    const sig = txt.slice(0, 200);
    // הודעה אוטומטית של וואטסאפ ביזנס (הודעת פתיחה / "לא זמינה"): נוסח שכבר זוהה כאוטומטי,
    // או הודעה שיצאה מהטלפון תוך שניות מרגע שהפונה כתב — אדם לא עונה כל כך מהר. הבוט נשאר בשיחה.
    const inAt = Math.max(this.lastIn.get(jid) || 0, (altJid && this.lastIn.get(altJid)) || 0);
    const instant = txt && inAt && Math.abs(at - inAt) < 8000;
    if (txt && (this.autoTexts.has(sig) || instant)) {
      if (instant) this.rememberAutoText(sig);
      for (const k of this.autoPaused.get(sig) || []) this.brain.pause(k, 0);
      console.log(`[${this.id}] הודעה אוטומטית מהטלפון בשיחה ${tail} — הבוט נשאר בשיחה וממשיך לענות`);
      return;
    }
    if (txt.length >= 12) {
      const seen = this.fromMeTexts.get(sig) || new Set();
      seen.add(pn);
      this.fromMeTexts.set(sig, seen);
      if (this.fromMeTexts.size > 300) this.fromMeTexts.delete(this.fromMeTexts.keys().next().value);
      if (seen.size >= 2) {
        this.rememberAutoText(sig);
        for (const k of this.autoPaused.get(sig) || []) this.brain.pause(k, 0);
        console.log(`[${this.id}] הודעה אוטומטית מהטלפון בשיחה ${tail} (אותו נוסח בכמה צ'אטים) — הבוט נשאר בשיחה`);
        return;
      }
      const list = this.autoPaused.get(sig) || [];
      list.push(jid); if (altJid) list.push(altJid);
      this.autoPaused.set(sig, list);
      if (this.autoPaused.size > 300) this.autoPaused.delete(this.autoPaused.keys().next().value);
    }

    this.cancelFollowup(jid, altJid, pn);
    for (const k of [jid, altJid, pn]) if (k) this.lastManual.set(k, Date.now());
    this.brain.pause(jid, 12);
    // אותה שיחה יכולה להופיע גם בכתובת @lid וגם בכתובת הטלפון — עוצרים את שתיהן.
    if (altJid) this.brain.pause(altJid, 12);
    console.log(`[${this.id}] ענית בעצמך בשיחה ${tail} — הבוט יוצא ממנה ל-12 שעות (${kinds.join(",")}, ${txt.length} תווים)`);
  }

  async stop() {
    this.stopped = true;
    clearTimeout(this.retryTimer);
    this.closeSocket();
    this.state.status = "stopped";
    this.state.lastEvent = "החיבור נעצר";
  }

  /**
   * חיבור בלי סריקה — מהטלפון לבד: וואטסאפ נותן "קישור באמצעות מספר טלפון",
   * ושם מקלידים את הקוד בן 8 התווים שאנחנו מבקשים כאן עבור המספר.
   */
  async pairingCode(phone) {
    let d = String(phone || "").replace(/\D/g, "");
    if (!d) throw new Error("צריך להזין את מספר הוואטסאפ שרוצים לחבר");
    d = d.startsWith("972") ? d : "972" + d.replace(/^0/, "");
    if (!/^972\d{8,9}$/.test(d)) throw new Error("מספר הטלפון לא נראה תקין");
    const t = this.tenant, mine = t?.ownerNumber;
    if (mine && d !== mine && (!t.adminOwned || this.wrongNumber(d, true))) throw new Error(`החשבון הזה שייך למספר ${local(mine)}, והקוד יכול לחבר רק אותו. כל מספר מתחבר בחשבון שלו.`);
    if (this.state.status === "wrong") throw new Error("קודם לוחצים על ״ניתוק וחיבור המספר הנכון״");
    if (this.state.status === "connected") throw new Error("החיבור הזה כבר מחובר");
    // קוד חיבור קשור לחלון החיבור הנוכחי. אם החלון כבר פתוח יותר מחצי דקה — פותחים חלון חדש (כ-6 דקות),
    // כדי שהקוד לא ימות באמצע ההקלדה.
    this.state.pairingCode = null; this.state.pairNote = "";
    // ניסיון קודם שלא הושלם משאיר זהות זמנית, ולכן כל ניסיון מתחיל מזהות נקייה. מספר שכבר מקושר (account) לא נמחק לעולם.
    const old = this.sock?.authState?.creds;
    if (this.state.status !== "qr" || !this.sock || Date.now() - (this.qrSince || 0) > 30_000 || old?.me) {
      console.log(`[${this.id}] פותח חלון חיבור חדש לקוד`);
      this.state.status = "starting";
      if (old && !old.account) { this.closeSocket(); fs.rmSync(authDirOf(this.id), { recursive: true, force: true }); }
      await this.start();
      const until = Date.now() + 20_000;
      while (this.state.status !== "qr" && Date.now() < until) await new Promise(r => setTimeout(r, 300));
      if (this.state.status !== "qr") throw new Error("החיבור עוד מתכונן — נסי שוב בעוד כמה שניות");
    }
    console.log(`[${this.id}] מבקש קוד חיבור למספר …${d.slice(-3)}`);
    const raw = await this.sock.requestPairingCode(d, easyCode());
    const code = String(raw).replace(/[^A-Z0-9]/gi, "").toUpperCase();
    this.state.pairTo = d;
    this.state.pairingCode = code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
    this.state.lastEvent = "ממתין להקלדת הקוד בטלפון";
    return this.state.pairingCode;
  }

  /** האם המספר הזה לא שייך לעסק הזה: רשום בעסק אחר, או (בקישור חדש של לקוח) שונה מהמספר שנרשם. */
  wrongNumber(me, fresh) {
    const t = this.tenant;
    if (!me || !t?.ownerNumber || me === t.ownerNumber) return false;
    return listTenants().some(x => x.id !== this.id && x.ownerNumber === me) || (fresh && !t.adminOwned);
  }

  /** סימון בדיסק שהמספר היה מחובר (גם לשומר, אחרי הפעלה מחדש). בחיבור הראשון בלבד — הודעה ללקוח שהוא מחובר. */
  markLinked(fresh = false) {
    const mark = linkedMark(this.id), was = fs.existsSync(mark) ? fs.readFileSync(mark, "utf8") : "", first = !was || (fresh && was !== this.state.me);
    startTrial(this.id, Date.now(), this.state.me);
    try { fs.writeFileSync(mark, String(this.state.me || Date.now())); } catch { return; }
    if (first && this.tenant?.contact) onFirstLink.send?.(this.tenant, this.state.me);
  }

  /** בזמן קישור ראשון: רושם ליומן מה וואטסאפ עונה בכל שלב (סוג ההודעה בלבד, בלי תוכן ובלי מפתחות). */
  traceLink(sock) {
    let left = 60;
    sock.ws.on("frame", (n) => {
      if (sock !== this.sock || !n?.tag || sock.authState?.creds?.account && n.tag !== "stream:error" || left-- <= 0) return;
      const kids = Array.isArray(n.content) ? n.content : [], a = n.attrs || {};
      const reg = kids.find(k => k.tag === "link_code_companion_reg"), stage = reg?.attrs?.stage;
      if (stage === "primary_hello") {
        try {
          const w = reg.content.find(k => k.tag === "link_code_pairing_wrapped_primary_ephemeral_pub").content;
          console.log(`[${this.id}] [link] הקוד שהוקלד ${codeMayMatch(sock.authState.creds.pairingCode, w) ? "נראה תואם" : "שונה מהקוד שהוצג"}`);
        } catch (e) { console.log(`[${this.id}] [link] בדיקת הקוד לא התאפשרה: ${e.message}`); }
      }
      if (stage === "refresh_code") { // הטלפון לא קיבל את הקוד: הקוד הזה כבר לא יעבוד
        this.state.pairingCode = null;
        this.state.pairNote = "החיבור לא הושלם, והקוד הקודם כבר לא תקף. הדרך הכי בטוחה עכשיו היא סריקה: פותחים את הדף הזה במחשב וסורקים עם הטלפון של העסק. אפשר גם ללחוץ שוב על ״קבלת קוד״ ולהקליד את הקוד החדש.";
      }
      const kid = kids.map(k => k.tag + (k.attrs?.stage ? `:${k.attrs.stage}` : "") + (k.attrs?.code ? ` ${k.attrs.code} ${k.attrs.text || ""}` : "")).slice(0, 4).join(", ");
      if (n.tag === "iq" && a.type === "result" && !kids.length) { if (this.state.pairingCode) console.log(`[${this.id}] [link] אישור מוואטסאפ`); return; }
      console.log(`[${this.id}] [link] ${n.tag} ${a.type || ""} ${a.code || ""} ${kid}`);
    });
  }

  /** ניתוק מוואטסאפ + מחיקת פרטי ההתחברות → QR חדש לסריקה */
  async disconnect() {
    const wrong = this.state.status === "wrong";
    try { await this.sock?.logout(); } catch { /* ignore */ }
    this.closeSocket();
    try { fs.rmSync(authDirOf(this.id), { recursive: true, force: true }); } catch { /* ignore */ }
    this.savedContacts.clear();
    if (wrong) { // מה שהגיע מהמספר הלא נכון לא נשאר בחשבון הזה, והחיבור הראשון עוד לפנינו
      dropRecent(this.id); this.leads.clear(); this.pending.clear();
      try { fs.rmSync(linkedMark(this.id), { force: true }); } catch { /* ignore */ }
      holdTrial(this.id);
    }
    this.state = { ...this.state, pairTo: null, pairNote: "", status: "starting", qrDataUrl: null, pairingCode: null, me: null, lastEvent: "יוצר קוד QR חדש…" };
    await this.start();
  }

  async safeSend(primaryJid, altJid, payload) {
    // לפונים: בלי אימוג'י ואייקונים — שפה מכילה במילים בלבד (בקשת קטי)
    if (payload?.text) payload = { ...payload, text: noEmoji(payload.text) };
    let lastErr = null;
    for (const t of [...new Set([primaryJid, altJid].filter(Boolean))]) {
      try {
        await this.send(t, payload);
        console.log(`[${this.id}] ✉️ נשלחה תשובה ל…${String(t).split("@")[0].slice(-3)} (${String(payload?.text || "").length} תווים)`);
        return t;
      }
      catch (e) { lastErr = e; console.error(`[${this.id}] שליחה ל…${String(t).split("@")[0].slice(-3)} נכשלה: ${e.message}`); }
    }
    throw lastErr || new Error("send failed");
  }

  async handleMessage(m) {
    const sock = this.sock;
    const tenant = this.tenant;
    if (!sock || !tenant) return;
    const jid = m.key?.remoteJid;
    if (this.isSelfChat(jid) || this.isSelfChat(m.key?.remoteJidAlt)) return; // "הודעה לעצמי" של בעל/ת המספר — לא עונים שם
    if (!jid || jid === "status@broadcast" || jid.endsWith("@g.us") || jid.endsWith("@broadcast") || jid.endsWith("@newsletter")) return;
    if (m.key?.id && BOT_SENT.has(m.key.id)) {
      console.log(`[${this.id}] לא עונה: הודעה שבוט אחר של המערכת שלח (התראה / תשובה) — לא מנהלים שיחת בוטים`);
      return;
    }

    // וואטסאפ עברה לכתובות @lid; כתובת הטלפון האמיתית מגיעה ב-remoteJidAlt (גרסה 7) או senderPn (ישן).
    const alt = [m.key?.remoteJidAlt, m.key?.senderPn].find(x => typeof x === "string" && x.endsWith("@s.whatsapp.net"));
    const senderPn = alt || null;
    const replyJid = jid.endsWith("@lid") && senderPn ? senderPn : jid;
    const pnSource = senderPn || (jid.endsWith("@s.whatsapp.net") ? jid : "");
    const phoneDigits = pnSource ? pnSource.split("@")[0].replace(/\D/g, "") : "";
    const owner = tenant.ownerNumber || "";
    // קטי (OWNER_NUMBER) היא בעלת הבית בחיבורים של המערכת עצמה (שלה / חיבור ההתראות),
    // גם אם בחיבור עצמו רשום מספר בעלים אחר. כך היא מדברת עם הבוט והמפקח מכל חיבור כזה.
    const ketyDigits = String(process.env.OWNER_NUMBER || "972543032349").replace(/\D/g, "");
    const isKety = !!phoneDigits && phoneDigits === ketyDigits && (tenant.adminOwned || tenant.id === process.env.NOTIFY_TENANT);
    const isOwner = (owner && phoneDigits === owner) || isKety;

    const last3 = (phoneDigits || "").slice(-3) || "?";

    // הודעה שהבוט לא הצליח לפענח (ההודעה עצמה הגיעה לטלפון כרגיל — רק העותק של הבוט נעול).
    // וואטסאפ מבקשת שליחה חוזרת לבד. לא כותבים לפונה כלום (זה מבלבל אנשים) —
    // אם תוך 20 שניות לא הגיעה גרסה קריאה, מסמנים לבעל/ת החיבור להציץ בוואטסאפ.
    if (!m.message && m.messageStubType) {
      const why = String(m.messageStubParameters?.[0] || "").replace(/[0-9]{6,}/g, "…").slice(0, 60);
      console.log(`[${this.id}] ⚠️ הודעה שלא פוענחה מ…${last3} (סוג ${m.messageStubType}${why ? ` · ${why}` : ""})`);
      if (!isOwner && this.isFresh(m, 600)) {
        const at = Date.now();
        setTimeout(() => {
          if ((this.lastReadable.get(replyJid) || 0) >= at || (this.lastReadable.get(jid) || 0) >= at) return;
          this.trackLead(replyJid, phoneDigits || jid.split("@")[0], { status: "unreadable" });
          this.brain.flag(phoneDigits || jid.split("@")[0], "הבוט לא הצליח לקרוא הודעה — כדאי להציץ בשיחה בוואטסאפ", false, "unreadable");
        }, Number(process.env.NUDGE_MS || 20000));
      }
      return;
    }

    const content =
      m.message?.ephemeralMessage?.message || m.message?.viewOnceMessage?.message ||
      m.message?.viewOnceMessageV2?.message || m.message?.viewOnceMessageV2Extension?.message ||
      m.message?.documentWithCaptionMessage?.message || m.message || {};
    const inner = content.deviceSentMessage?.message || content;
    let text =
      inner.conversation || inner.extendedTextMessage?.text || inner.imageMessage?.caption ||
      inner.videoMessage?.caption || inner.buttonsResponseMessage?.selectedDisplayText ||
      inner.templateButtonReplyMessage?.selectedId || inner.listResponseMessage?.title ||
      inner.ephemeralMessage?.message?.extendedTextMessage?.text || inner.ephemeralMessage?.message?.conversation ||
      inner.editedMessage?.message?.conversation || inner.editedMessage?.message?.extendedTextMessage?.text ||
      inner.protocolMessage?.editedMessage?.conversation || inner.protocolMessage?.editedMessage?.extendedTextMessage?.text || "";

    const audio = inner.audioMessage || content.audioMessage;
    // פרטיות: בלוג לא נרשם תוכן ההודעה ולא המספר המלא — רק 3 ספרות אחרונות ואורך.
    const kinds = Object.keys(inner || {}).filter(k => k !== "messageContextInfo").join(",") || "ריק";
    console.log(`[${this.id}] 📩 פנייה …${last3} | owner:${!!isOwner} | audio:${!!audio} | ${(text || "").length} תווים | סוג:${kinds}`);
    if (text.trim() || audio) { this.lastReadable.set(jid, Date.now()); this.lastReadable.set(replyJid, Date.now()); }
    if (!isOwner && (text.trim() || audio || inner.imageMessage || inner.videoMessage || inner.documentMessage)) {
      const source = leadSource(inner, text);
      const isNew = !this.leads.has(replyJid);
      this.trackLead(replyJid, phoneDigits || jid.split("@")[0], { source, preview: isNew ? (text || "").slice(0, 90) : undefined, status: "waiting", count: 1 });
      if (isNew) {
        console.log(`[${this.id}] מקור הפנייה מ…${last3}: ${source.label}`);
        // קריאה מה-CRM: הפונה כבר קיים שם? מסמנים בפניות האחרונות (בלי לעכב את התשובה).
        this.crm.lookup(phoneDigits).then(r => {
          if (!r?.found) return;
          const l = this.leads.get(replyJid);
          if (l) l.crm = "existing";
          console.log(`[${this.id}] …${last3} כבר קיים ב-CRM`);
        }).catch(() => {});
      }
    }

    // ===== מצב קליניקה: כולם (כולל אנשי קשר) מקבלים פעם אחת "לא זמינה" =====
    if (!isOwner && clinicState(this.id)) {
      const real = text.trim() || audio || inner.imageMessage || inner.videoMessage || inner.documentMessage;
      if (real) await this.clinicReply({ m, jid, replyJid, phoneDigits, owner, text: text.trim() });
      return;
    }

    let fromVoice = false;
    if (!text.trim() && audio) {
      // קודם בודקים אם מותר לענות בשיחה הזו בכלל (נלקחה ידנית / איש קשר שמור / חסום)
      const why = isOwner ? "" : this.gateReason({ jid, replyJid, phoneDigits });
      if (why) {
        console.log(`[${this.id}] לא עונה (הקלטה): ${why}`);
        this.trackLead(replyJid, phoneDigits || jid.split("@")[0], { status: "skipped", reason: why });
        if (why === MANUAL_REASON) this.scheduleHandoff({ jid, replyJid, phoneDigits, text: "[הקלטה]" });
        return;
      }
      const spoken = await transcribe(m, log);
      if (!spoken) {
        // בלי תמלול (אין קרדיט ב-OpenAI): מבקשים לכתוב — פעם אחת בשעה לכל היותר, לא על כל הקלטה
        if (Date.now() - (this.nudged.get(replyJid) || 0) > 3600 * 1000) {
          this.nudged.set(replyJid, Date.now());
          await sock.readMessages([m.key]);
          await this.safeSend(replyJid, jid, { text: isOwner ? "לא הצלחתי לתמלל את ההקלטה. אפשר לכתוב לי?" : "קיבלתי את ההקלטה 🙏 כרגע נוח לי יותר בכתב — אפשר לכתוב לי במילים?" });
        }
        return;
      }
      text = spoken;
      fromVoice = true;
    }
    if (!text.trim()) {
      // תמונה/סרטון/מסמך בלי מילים — עונים בעדינות פעם אחת (לא לסטיקרים, תגובות והודעות מערכת).
      const media = inner.imageMessage || inner.videoMessage || inner.documentMessage;
      if (media && !isOwner && this.gate({ jid, replyJid, phoneDigits }) && Date.now() - (this.nudged.get(replyJid) || 0) > 3600 * 1000) {
        this.nudged.set(replyJid, Date.now());
        await this.safeSend(replyJid, jid, { text: "קיבלתי, תודה 🙏 כדי שאוכל לעזור — אפשר לכתוב לי במילים מה תרצי?" });
      }
      return;
    }

    // ===== בעל/ת החיבור מדבר/ת עם הסוכן =====
    if (isOwner) {
      await sock.readMessages([m.key]);
      // לוח המשימות: "משימות", "מאשרת 12", "בוצע 12", "תדחי 12", "תזכירי לי ...", "משימה לשגב: ..."
      const taskReply = isKety ? taskCommand(TASKS, text.trim()) : null;
      if (taskReply !== null) {
        await this.safeSend(replyJid, jid, { text: fromVoice ? `${taskReply}\n\nשמעתי: "${text.trim().slice(0, 200)}"` : taskReply });
        return;
      }
      const clinic = this.clinicOwnerCommand(text.trim(), isKety);
      const multi = clinic !== null ? clinic : await this.ownerSend(text.trim(), replyJid);
      const cmd = multi !== null ? multi : await handleCommand(this.brain, text.trim(), sock);
      // כל מה שאינו פקודה של הבוט עובר למפקח של צוות הסוכנים, והתשובה ממנו תחזור לכאן.
      // רק הודעות של קטי: מה שלקוח כותב לבוט שלו נשאר אצלו.
      if (cmd === null && phoneDigits === ketyDigits && supervisorEnabled()) {
        const ok = await forwardToSupervisor(text.trim(), { voice: fromVoice });
        if (ok) {
          await this.safeSend(replyJid, jid, { text: `קיבלתי ✓ העברתי למפקח, התשובה תגיע לכאן בעוד כמה דקות.${fromVoice ? `\n\nשמעתי: "${text.trim().slice(0, 300)}"` : ""}` });
          return;
        }
      }
      const reply = cmd !== null ? cmd
        : (await this.brain.thinkAsOwner(jid, text.trim(), this.ownerSystem(), ownerContext(this.brain))) || localManageReply(this.brain, text.trim());
      await this.safeSend(replyJid, jid, { text: reply });
      // קטי דיברה (למשל בנהיגה): עונים לה גם בקול.
      if (fromVoice && reply) {
        const audio = await speak(String(reply).replace(/[*_#`>]/g, ""));
        if (audio) await this.safeSend(replyJid, jid, { audio, mimetype: "audio/ogg; codecs=opus", ptt: true }).catch(e => console.error(`[${this.id}] קולי לקטי נכשל:`, e.message));
      }
      return;
    }

    const gateReason = this.gateReason({ jid, replyJid, phoneDigits });
    if (gateReason) {
      console.log(`[${this.id}] לא עונה: ${gateReason}`);
      this.trackLead(replyJid, phoneDigits || jid.split("@")[0], { status: "skipped", reason: gateReason });
      if (gateReason === MANUAL_REASON) this.scheduleHandoff({ jid, replyJid, phoneDigits, text });
      return;
    }
    const convKey = replyJid;

    // מחכים כמה שניות — אם האדם שולח עוד הודעות ברצף, עונים פעם אחת על הכל (כמו אדם).
    const p = this.pending.get(convKey) || { texts: [], keys: [] };
    p.texts.push(text.trim()); p.keys.push(m.key);
    Object.assign(p, { jid, replyJid, phoneDigits, owner, name: p.name || m.pushName || "" });
    clearTimeout(p.timer);
    this.pending.set(convKey, p);
    if (DEBOUNCE_MS <= 0) { this.pending.delete(convKey); return this.reply(convKey, p); }
    p.timer = setTimeout(() => {
      this.pending.delete(convKey);
      this.reply(convKey, p).catch(e => console.error(`[${this.id}] שגיאה בתשובה:`, e.message));
    }, DEBOUNCE_MS);
  }

  /** "אני בקליניקה" / "חזרתי". מקטי — חל על כל המספרים שלה; מבעלים אחר — רק על החיבור שלו. null אם זו לא הפקודה. */
  clinicOwnerCommand(text, isKety) {
    const cmd = clinicCommand(text);
    if (!cmd) return null;
    const ids = new Set([this.id]);
    if (isKety) {
      for (const t of listTenants()) if (t.adminOwned || t.id === process.env.NOTIFY_TENANT || t.ownerNumber === "972542306016") ids.add(t.id);
    }
    if (cmd === "on") {
      // תשובות שכבר ממתינות לשליחה — מבוטלות, כדי שלא תצא תשובה רגילה אחרי שנכנסת לקליניקה
      for (const id of ids) {
        const s = id === this.id ? this : getSession(id);
        for (const p of s?.pending.values() || []) clearTimeout(p.timer);
        s?.pending.clear();
      }
      clinicOn([...ids]);
      return 'מצב קליניקה פועל. מי שיכתוב, כולל אנשי קשר, יקבל פעם אחת:\n"' + CLINIC_REPLY + '"\nלסיום כתבי "חזרתי". נכבה לבד אחרי 3 שעות.';
    }
    const told = clinicOff([...ids]);
    return "מצב קליניקה כבוי, הבוט חזר לרגיל." + (told.length ? `\n\nקיבלו הודעה (${told.length}):\n${told.slice(0, 20).join("\n")}` : "\nאף אחד לא כתב בזמן הזה.");
  }

  async clinicReply({ m, jid, replyJid, phoneDigits, owner, text }) {
    const tenant = this.tenant;
    // לא שולחים: חשבון לא מאושר / מענה כבוי / סוכן מושהה / חסומים / הודעות ישנות / ספאם ואוטומציות
    if (tenant.approved === false || !tenant.settings?.active || this.brain.isGloballyPaused()) return;
    if (phoneDigits && (BLOCKLIST.has(phoneDigits) || (!ALLOWLIST.has(phoneDigits) && BLOCK_PREFIXES.some(p => phoneDigits.startsWith(p))))) return;
    if (!this.isFresh(m, 600)) return;
    const crisis = CRISIS_RE.test(text);
    if (!crisis && ["spam", "auto"].includes(classifyMessage(text))) return;
    const name = m.pushName || "";
    const num = /^972\d+$/.test(phoneDigits) ? "0" + phoneDigits.slice(3) : phoneDigits || "מספר לא ידוע";
    const who = `${name} ${num}`.trim();
    if (crisis) {
      this.brain.flag(phoneDigits || jid.split("@")[0], text, true);
      if (owner) await this.send(`${owner}@s.whatsapp.net`, { text: `מצוקה, דורש התייחסות אישית\nמ: ${who}\n\n${text}` }).catch(e => console.error(`[${this.id}] התראה נכשלה:`, e.message));
    }
    if (clinicState(this.id)?.told[replyJid] && !crisis) return; // פעם אחת לכל אדם
    this.hourly = this.hourly.filter(t => Date.now() - t < 3600 * 1000);
    if (!crisis && this.hourly.length >= MAX_PER_HOUR) return;
    clinicMarkTold(this.id, replyJid, who); // מסמנים לפני השליחה, כדי ששתי הודעות ברצף לא יקבלו פעמיים
    this.hourly.push(Date.now());
    await this.safeSend(replyJid, jid, { text: crisis ? `${CLINIC_REPLY}\n${CLINIC_CRISIS_LINE}` : CLINIC_REPLY });
    this.trackLead(replyJid, phoneDigits || jid.split("@")[0], { status: "answered", reason: undefined });
  }

  /** מגבלות קצב: "" אם מותר לשלוח עכשיו, אחרת הסיבה. */
  rateReason(convKey) {
    const now = Date.now();
    this.hourly = this.hourly.filter(t => now - t < 3600 * 1000);
    const chatTimes = (this.replyTimes.get(convKey) || []).filter(t => now - t < 10 * 60 * 1000);
    this.replyTimes.set(convKey, chatTimes);
    if (chatTimes.length >= MAX_PER_CHAT_10MIN) {
      // נראה כמו לולאה עם בוט אחר, או שיחה מהירה מדי — עוצרים את השיחה לשעה ומסמנים
      this.cooldown.set(convKey, now + 3600 * 1000);
      // התראה אחת בלבד — ברגע שהעצירה מתחילה
      this.brain.flag(convKey.split("@")[0], "הבוט עצר שיחה מהירה מדי (אולי בוט אחר) — כדאי להציץ", false, "human");
      return COOLDOWN_REASON;
    }
    if (this.tenant?.billing) {
      const day = (this.dayTimes.get(convKey) || []).filter(t => now - t < 24 * 3600 * 1000);
      this.dayTimes.set(convKey, day);
      if (day.length >= MAX_PER_CHAT_DAY) {
        if (!this.dayTold.has(convKey) || now - this.dayTold.get(convKey) > 24 * 3600 * 1000) {
          this.dayTold.set(convKey, now);
          this.brain.flag(convKey.split("@")[0], "אותו אדם כתב היום הרבה מאוד הודעות, וסמי הפסיק לענות לו עד מחר. כדאי לענות בעצמכם", false, "human");
        }
        return "אותו אדם קיבל היום הרבה תשובות, וסמי ימשיך איתו מחר";
      }
    }
    if (this.hourly.length >= MAX_PER_HOUR) return `הגיע למקסימום ${MAX_PER_HOUR} תשובות בשעה (הגנה מחסימה)`;
    return "";
  }

  async reply(convKey, p) {
    const sock = this.sock;
    if (!sock) return;
    const { jid, replyJid, phoneDigits, owner } = p;
    const text = p.texts.join("\n");
    const who = phoneDigits || jid.split("@")[0];
    const gateReason = blockReason(this.tenant) || this.gateReason({ jid, replyJid, phoneDigits }) || this.rateReason(convKey);
    if (gateReason) {
      console.log(`[${this.id}] לא עונה: ${gateReason}`);
      this.trackLead(replyJid, who, { status: "skipped", reason: gateReason });
      return;
    }

    this.cancelFollowup(convKey, jid); // הפונה כתב/ה שוב — התזכורת הקודמת כבר לא רלוונטית
    // עסק שפנינו אליו יזומות: הבוט זוכר את ההקשר (גם אחרי ריסטארט). ביקש הסרה — מאשרים פעם אחת ולא פונים יותר.
    const outSt = this.id === OUTREACH_TENANT && phoneDigits ? loadOutreach(this.id) : null;
    const outRec = outSt?.sent[phoneDigits];
    if (outRec) this.brain.setOutreach(convKey, outRec);
    if (outRec && OPTOUT_RE.test(text)) {
      const st = outSt;
      if (!st.optout[phoneDigits]) {
        st.optout[phoneDigits] = Date.now(); saveOutreach(this.id, st);
        await this.safeSend(replyJid, jid, { text: "בטח, הסרתי. סליחה על ההפרעה ויום טוב." });
        this.brain.pause(convKey, 24 * 365);
        console.log(`[${this.id}] …${phoneDigits.slice(-3)} ביקש/ה הסרה מפניות יזומות — הוסר/ה`);
        return;
      }
    }
    const out = await this.brain.think(convKey, text.trim(), { source: this.leads.get(replyJid)?.source });
    if (out.ignore) {
      // ספאם / פרסום חוזר — לא עונים ולא מסמנים כנקרא (שיישאר לקטי למחוק)
      console.log(`[${this.id}] לא עונה: ${out.reason}`);
      this.trackLead(replyJid, phoneDigits || jid.split("@")[0], { status: "skipped", reason: out.reason });
      return;
    }
    await sock.readMessages(p.keys);
    await sock.sendPresenceUpdate("composing", replyJid);
    await new Promise(r => setTimeout(r, shortDelay(out.reply)));
    await sock.sendPresenceUpdate("paused", replyJid);
    await this.safeSend(replyJid, jid, { text: out.reply });
    this.state.handled++;
    addReply(this.id);
    this.brain.countHandled();
    const nowT = Date.now();
    this.hourly.push(nowT);
    this.replyTimes.set(convKey, [...(this.replyTimes.get(convKey) || []), nowT]);
    if (this.tenant?.billing) this.dayTimes.set(convKey, [...(this.dayTimes.get(convKey) || []), nowT]);
    this.trackLead(replyJid, phoneDigits || jid.split("@")[0], { status: "answered", reason: undefined });

    this.addTalk(replyJid, [false, text.trim()], [true, out.reply]);
    if (out.followup && !out.human && !out.alert) this.scheduleFollowup(convKey, { jid, replyJid, phoneDigits });
    // לא ענו תוך שעה? שאלה עדינה אחת על שיחת היכרות + קישור (פעם אחת בשיחה, רק אם עוד לא נשלח קישור)
    else if (!out.human && !out.alert && !out.ended && !out.hot && !this.hasBookingLink(out.reply)) this.scheduleNudge(convKey, { jid, replyJid, phoneDigits });
    // הליד ל-HubSpot (אם החיבור מחובר ל-HubSpot) — ברקע, לא מעכב ולא מפיל את הבוט
    const lead = this.leads.get(replyJid) || {};
    const crmEv = { key: convKey, phone: phoneDigits, name: p.name, stage: out.stage || "new", source: lead.source?.label, first: lead.preview, text: text.trim() };
    this.hub.sync(crmEv).catch(() => {});
    this.crm.sync(crmEv).catch(() => {});
    if (out.human) this.brain.pause(convKey, 12);
    // לא הייתה תשובה בטקסטים של העסק — מסמנים לבעלים כדי שיוסיפו שאלה ותשובה.
    if (out.unanswered && !out.alert && !out.human) this.brain.flag(phoneDigits || jid.split("@")[0], text.trim(), false, "unanswered");
    // אצל לקוחות של סמי: גם שאלה בלי תשובה מגיעה לבעל/ת העסק בוואטסאפ, לכל היותר פעם בשעה לכל שיחה.
    if (out.unanswered && !out.alert && !out.human && !out.hot && owner && !this.tenant?.adminOwned && nowT - (this.askedOwner.get(convKey) || 0) > 3600 * 1000) {
      this.askedOwner.set(convKey, nowT);
      await this.send(`${owner}@s.whatsapp.net`, { text: `❔ שאלו משהו שאין לי עליו תשובה\nמ: ${phoneDigits || who}\n\nכתבו: ${text.trim()}\n\nעניתי: ${out.reply}\n\nאפשר להוסיף את התשובה באזור האישי, ובפעם הבאה אענה לבד.` }).catch(e => console.error(`[${this.id}] כשל בשליחת התראה:`, e.message));
    }
    if (out.alert || out.human || out.hot) {
      const from = phoneDigits || jid.split("@")[0];
      this.brain.flag(from, text.trim(), out.alert, out.alert || out.human ? undefined : "hot");
      if (owner) {
        // ליד חם: כתב/ה יום ושעה לשיחת היכרות, או קבע/ה בקלנדלי — לחזור אליו/ה לאשר.
        const tag = out.alert ? "🔴 מצוקה — דורש התייחסות אישית" : out.human ? "🟡 ביקשו לדבר איתך"
          : `🟢 ליד רוצה לקבוע שיחת היכרות — כדאי לחזור לאשר${/^972\d+$/.test(from) ? `\nטלפון: 0${from.slice(3)}` : ""}`;
        try {
          await this.send(`${owner}@s.whatsapp.net`, { text: `${tag}\nמ: ${from}\n\nכתבו: ${text.trim()}\n\nהסוכן ענה: ${out.reply}` });
        } catch (e) { console.error(`[${this.id}] כשל בשליחת התראה:`, e.message); }
      }
    }
  }

  scheduleFollowup(key, { jid, replyJid, phoneDigits }) {
    this.followups.set(key, { jid, replyJid, phoneDigits, dueAt: Date.now() + FOLLOWUP_MS });
    saveFollowups(this.id, this.followups);
    console.log(`[${this.id}] ⏰ תזכורת לשיחה …${String(phoneDigits || key).replace(/@.*/, "").slice(-3)} בעוד ${Math.round(FOLLOWUP_MS / 86400000)} ימים`);
  }
  /**
   * הפונה כתב בשיחה שבעל/ת החיבור לקחו, ולא קיבל מענה: אחרי המתנה קצרה (אם לא ענו בינתיים) —
   * הודעה אחת: "העברתי את ההודעה לקטי, ואם נוח לך אפשר לקבוע איתה ישירות כאן: …". פעם אחת ב-12 שעות.
   */
  scheduleHandoff({ jid, replyJid, phoneDigits, text = "" }) {
    const key = replyJid || jid;
    const now = Date.now();
    // "תודה" / "אוקיי" / "בסדר" אחרי שקטי ענתה — זה סיום, לא בקשה למענה. רק שאלה או הודעה של ממש.
    const t = String(text || "").replace(/\p{Extended_Pictographic}|\uFE0F/gu, "").trim();
    const ack = !t || /^(תודה( רבה)?|תנקס|אוקי+|אוקיי+|ok|בסדר( גמור)?|סבבה|מעולה|יופי|אחלה|מצוין|נהדר|בטח|כן|לא|👍)[\s.!,]*$/i.test(t);
    if (ack || (t.length < 25 && !/[?？]/.test(t) && t !== "[הקלטה]")) return;
    if (now - (this.handoffs.get(key) || 0) < 12 * 3600 * 1000) return;
    this.handoffs.set(key, now);
    const at = now;
    const tail = String(phoneDigits || key).replace(/@.*/, "").slice(-3);
    setTimeout(async () => {
      try {
        const manualSince = Math.max(this.lastManual.get(jid) || 0, this.lastManual.get(replyJid) || 0, phoneDigits ? (this.lastManual.get(`${phoneDigits}@s.whatsapp.net`) || 0) : 0);
        if (manualSince > at) { console.log(`[${this.id}] ענית בעצמך ל…${tail} — לא נשלחה הודעת העברה`); return; }
        const t = this.tenant;
        if (!this.sock || !t?.settings?.active || (phoneDigits && BLOCKLIST.has(phoneDigits))) return;
        const p = t.profile || {};
        const link = p.kind === "business" ? p.bookingLink : CALENDLY_LINK;
        const text = (p.kind === "business" ? "תודה, העברתי את ההודעה, ויחזרו אלייך בהקדם." : "תודה, העברתי את ההודעה לקטי, והיא תחזור אלייך בהקדם.") +
          (link ? ` אם נוח לך, אפשר גם לקבוע שיחה ישירות כאן: ${link}` : "");
        await this.safeSend(replyJid, jid, { text });
        this.brain.flag(phoneDigits || key.split("@")[0], "הפונה כתב/ה שוב בשיחה שלקחת — נשלחה הודעת העברה + קישור לקביעה", false, "human");
        this.trackLead(key, phoneDigits || key.split("@")[0], { status: "answered", reason: "נשלחה הודעת העברה אלייך + קישור לקביעה" });
        console.log(`[${this.id}] ↪️ ‏…${tail} כתב/ה בשיחה שלקחת ולא קיבל/ה מענה — נשלחה הודעת העברה + קישור`);
      } catch (e) { console.error(`[${this.id}] הודעת העברה ל…${tail} נכשלה: ${e.message}`); }
    }, handoffWaitMs());
  }

  /** שליחה חד-פעמית בשם בעל/ת המספר מתוך משתנה סביבה (ראו SEND_ONCE / SEND_OFFER). */
  scheduleOwnerSend(sock, envName, markName, isOffer) {
    const parsed = parseOwnerSend(process.env[envName]);
    if (!parsed || parsed.from !== this.state.me) return;
    this.ownerSendDone ||= {};
    if (this.ownerSendDone[envName]) return;
    const { to, body } = parsed;
    const sig = `${parsed.from}|${to}|${body}`;
    const mark = path.join(path.dirname(authDirOf(this.id)), markName);
    let done = ""; try { done = fs.readFileSync(mark, "utf8"); } catch { /* first time */ }
    if (done === sig) return;
    this.ownerSendDone[envName] = true;
    const wait = Math.max(6000, msUntilDaytime());
    if (wait > 6000) console.log(`[${this.id}] ${isOffer ? "הצעה" : "הודעה"} ל…${to.slice(-3)} תישלח בבוקר (עכשיו לילה)`);
    setTimeout(async () => {
      if (sock !== this.sock) { this.ownerSendDone[envName] = false; return; }
      try {
        const jid = `${to}@s.whatsapp.net`;
        await this.send(jid, isOffer ? { text: offerText(body), viewOnce: true } : { text: body });
        this.brain.pause(jid, 12);
        fs.writeFileSync(mark, sig);
        console.log(`[${this.id}] ✉️ ${isOffer ? "הצעה בצפייה חד-פעמית" : "הודעה בשם בעל/ת המספר"} נשלחה ל…${to.slice(-3)}`);
      } catch (e) { this.ownerSendDone[envName] = false; console.error(`[${this.id}] ❌ שליחה ל…${to.slice(-3)} נכשלה:`, e.message); }
    }, wait);
  }

  /** הצ'אט עם עצמי (לפי מספר הטלפון או ה-LID של החיבור) */
  isSelfChat(jid) {
    const u = String(jid || "").split("@")[0].split(":")[0];
    if (!u) return false;
    const me = String(this.sock?.user?.id || "").split("@")[0].split(":")[0];
    const lid = String(this.sock?.user?.lid || "").split("@")[0].split(":")[0];
    return u === me || (!!lid && u === lid) || u === this.state.me;
  }

  /**
   * פקודות מבעל/ת המספר, מהצ'אט "הודעה לעצמי" בוואטסאפ:
   *   שלח ל0501234567: טקסט   ·   שלח ל0501234567, 0527654321: טקסט
   *   סטטוס · לידים · השהה · המשך · אפס שיחה 050… · עזרה  · וכל שאלה חופשית.
   */
  async handleSelfCommand(m) {
    if (!m?.key?.id || this.sentIds.has(m.key.id)) return; // תשובה של הבוט עצמו
    const inner = m.message?.ephemeralMessage?.message || m.message || {};
    const self = m.key.remoteJid;
    // פלייר / תמונה / PDF / סרטון עם הכיתוב "שלח ל050…[: טקסט]" — נשלח לכל המספרים.
    const media = inner.imageMessage || inner.documentMessage || inner.documentWithCaptionMessage?.message?.documentMessage || inner.videoMessage;
    if (media) {
      const cap = String(media.caption || "").trim();
      if (!/^שלח[י]?\s+ל/.test(cap)) return;
      let buf;
      try { buf = await downloadMediaMessage(m, "buffer", {}, { logger: log, reuploadRequest: this.sock?.updateMediaMessage }); }
      catch (e) { await this.send(self, { text: `לא הצלחתי להוריד את הקובץ: ${e.message}` }); return; }
      const kind = inner.imageMessage ? "image" : inner.videoMessage ? "video" : "document";
      const asPayload = (body) => kind === "image" ? { image: buf, caption: body || undefined }
        : kind === "video" ? { video: buf, caption: body || undefined }
        : { document: buf, mimetype: media.mimetype || "application/pdf", fileName: media.fileName || "flyer.pdf", caption: body || undefined };
      console.log(`[${this.id}] פקודת שליחת ${kind} מבעל/ת המספר (הודעה לעצמי)`);
      const r = await this.ownerSend(cap.includes(":") ? cap : cap + ":", self, asPayload);
      await this.send(self, { text: noEmoji(r || "כתבי בכיתוב של הקובץ: שלח ל0501234567 (ואפשר גם: טקסט אחרי נקודתיים)") });
      return;
    }
    const text = String(inner.conversation || inner.extendedTextMessage?.text || "").trim();
    if (!text) {
      if (inner.audioMessage) await this.send(self, { text: "כרגע אני מבין פקודות בכתב בלבד. כתבי למשל: שלח ל0501234567: הטקסט" });
      return;
    }
    // הודעות רגילות שכותבים לעצמך (תזכורות, פתקים) — לא פקודות. רק מה שנראה כמו פקודה או פנייה לבוט.
    // גשר למערכת הלידים (רק בחיבור שהוגדר לזה): "פנייה לעסקים 10" = תצוגה, "אשר פנייה" = שליחה
    if (this.id === OUTREACH_TENANT && /^(פני(י)?ה לעסקים|פניות לעסקים)/.test(text)) {
      const n = Math.max(1, Math.min(DAILY_CAP, Number((text.match(/\d+/) || [])[0]) || 10));
      await this.send(self, { text: "מכינה הודעות פתיחה מתוך מערכת הלידים, רגע..." });
      await this.send(self, { text: noEmoji(await this.outreachPreview(n)) });
      return;
    }
    if (this.id === OUTREACH_TENANT && /^אשר פני(י)?ה/.test(text)) {
      await this.send(self, { text: noEmoji(await this.outreachSend(self)) });
      return;
    }
    const looksLikeCommand = /^(שלח|שלחי|סטטוס|status|לידים|leads|השהה|עצור|pause|המשך|הפעל|resume|אפס שיחה|reset|עזרה|פקודות|help|בוט[,:\s])/i.test(text);
    if (!looksLikeCommand) return;
    const q = text.replace(/^בוט[,:\s]+/, "").trim();
    console.log(`[${this.id}] פקודה מבעל/ת המספר (הודעה לעצמי)`);
    const multi = await this.ownerSend(q, self);
    let reply = multi !== null ? multi : await handleCommand(this.brain, q, { sendMessage: (to, p) => this.send(to, p) });
    if (reply === null) reply = (await this.brain.thinkAsOwner(self, q, this.ownerSystem(), ownerContext(this.brain))) || localManageReply(this.brain, q);
    await this.send(self, { text: noEmoji(reply) });
  }

  /**
   * "שלח ל<מספרים>: <טקסט>" לכמה מספרים — לאט ובזהירות (רווח של 20-40 שניות בין הודעות,
   * עד 30 מספרים בפקודה), כדי שוואטסאפ לא יחסום. מחזיר null אם זו לא פקודת שליחה לכמה מספרים.
   */
  async ownerSend(text, reportTo, asPayload = null) {
    // asPayload: לשליחת קובץ (פלייר) — אז הטקסט אחרי הנקודתיים הוא כיתוב ואפשר להשאיר אותו ריק.
    const mm = String(text).match(asPayload ? /^שלח[י]?\s+ל[-\s]*([0-9+\-\s,;\n]{9,})\s*:\s*([\s\S]*)$/ : /^שלח[י]?\s+ל[-\s]*([0-9+\-\s,;\n]{9,})\s*:\s*([\s\S]+)$/);
    if (!mm) return null;
    const payloadOf = (body) => (asPayload ? asPayload(body) : { text: body });
    const nums = [...new Set(mm[1].split(/[,;\n]+/).map(x => x.replace(/\D/g, "")).filter(x => x.length >= 9)
      .map(d => (d.startsWith("972") ? d : "972" + d.replace(/^0/, ""))))].filter(d => /^972\d{8,9}$/.test(d));
    const body = mm[2].trim();
    if (!nums.length) return "לא מצאתי מספר תקין. כתבי למשל: שלח ל0501234567: הטקסט";
    if (nums.length === 1) {
      try {
        await this.send(`${nums[0]}@s.whatsapp.net`, payloadOf(body));
        this.brain.pause(`${nums[0]}@s.whatsapp.net`, 12);
        return `נשלח ל-0${nums[0].slice(3)}. הבוט לא יתערב בשיחה הזו ב-12 השעות הקרובות.`;
      } catch (e) { return `השליחה נכשלה: ${e.message}`; }
    }
    if (nums.length > 30) return `אפשר עד 30 מספרים בפקודה אחת (כתבת ${nums.length}), כדי שוואטסאפ לא יחסום את המספר. חלקי לכמה פקודות.`;
    const gap = () => Number(process.env.BULK_GAP_MS ?? 20000) * (1 + Math.random());
    (async () => {
      let ok = 0; const failed = [];
      for (const [i, n] of nums.entries()) {
        if (i) await new Promise(r => setTimeout(r, gap()));
        try { await this.send(`${n}@s.whatsapp.net`, payloadOf(body)); this.brain.pause(`${n}@s.whatsapp.net`, 12); ok++; }
        catch (e) { failed.push("0" + n.slice(3)); console.error(`[${this.id}] שליחה יזומה ל…${n.slice(-3)} נכשלה: ${e.message}`); }
      }
      console.log(`[${this.id}] שליחה יזומה הסתיימה: ${ok}/${nums.length}`);
      try { await this.send(reportTo, { text: `נשלח ל-${ok} מתוך ${nums.length} מספרים.${failed.length ? ` לא נשלח ל: ${failed.join(", ")}` : ""} הבוט לא יתערב בשיחות האלה ב-12 השעות הקרובות.` }); } catch { /* ignore */ }
    })().catch(() => {});
    return `שולחת ל-${nums.length} מספרים, אחד-אחד בהפרש של חצי דקה בערך (כדי שוואטסאפ לא יחסום). אעדכן כאן כשאסיים.`;
  }

  /** תצוגה: מושך עסקים מהמערכת, Claude כותב לכל אחד הודעה — ושום דבר לא נשלח עד "אשר פנייה". */
  async outreachPreview(n = 10) {
    let leads;
    try { leads = await fetchB2BLeads(); } catch (e) { return `לא הצלחתי להתחבר למערכת הלידים: ${e.message}`; }
    const st = loadOutreach(this.id);
    const isBlocked = (d) => !!this.gateReason({ jid: `${d}@s.whatsapp.net`, replyJid: `${d}@s.whatsapp.net`, phoneDigits: d });
    const all = pickOutreach(leads, st, { n: 1000, isBlocked });
    const picked = all.slice(0, n);
    if (!picked.length) return `במערכת הלידים יש ${leads.length} עסקים חדשים, אבל אין ביניהם מספר נייד שעוד לא פנינו אליו.`;
    st.pending = [];
    for (const l of picked) {
      try { st.pending.push({ ...l, text: await this.brain.writeOutreach(l) }); }
      catch (e) { console.error(`[${this.id}] כתיבת פנייה ל…${l.digits.slice(-3)} נכשלה: ${e.message}`); }
    }
    saveOutreach(this.id, st);
    const left = Math.max(0, DAILY_CAP - sentToday(st));
    const sample = st.pending.slice(0, 3).map(p => `• ${p.company}${p.sector ? ` (${p.sector}${p.city ? `, ${p.city}` : ""})` : ""}:\n${p.text}`).join("\n\n");
    return `במערכת הלידים: ${leads.length} עסקים שעוד לא פנו אליהם, מתוכם ${all.length} עם נייד לוואטסאפ.\n` +
      `הכנתי ${st.pending.length} הודעות, כל אחת מותאמת לעסק. 3 לדוגמה:\n\n${sample}\n\n` +
      `לשליחה כתבי: אשר פנייה\n(יישלחו אחת-אחת בהפרש של כמה דקות. היום אפשר לשלוח עוד ${left}.)`;
  }

  /** שולח את ההודעות שאושרו — אחת-אחת, בהפרש של 3-6 דקות, עד המגבלה היומית. */
  async outreachSend(reportTo) {
    const st = loadOutreach(this.id);
    if (!st.pending?.length) return "אין הודעות שממתינות לאישור. כתבי קודם: פנייה לעסקים 10";
    const left = Math.max(0, DAILY_CAP - sentToday(st));
    if (!left) return `הגענו למגבלה היומית (${DAILY_CAP}). אפשר לאשר שוב מחר.`;
    const batch = st.pending.slice(0, left);
    st.pending = st.pending.slice(left); saveOutreach(this.id, st);
    const gap = () => Number(process.env.OUTREACH_GAP_MS ?? 180000) * (1 + Math.random());
    (async () => {
      let ok = 0;
      for (const [i, p] of batch.entries()) {
        if (i) await new Promise(r => setTimeout(r, gap()));
        const jid = `${p.digits}@s.whatsapp.net`;
        const fresh = loadOutreach(this.id);
        if (fresh.sent[p.digits] || fresh.optout[p.digits] || this.gateReason({ jid, replyJid: jid, phoneDigits: p.digits })) continue;
        try {
          await this.send(jid, { text: p.text });
          this.brain.setOutreach(jid, { company: p.company, sector: p.sector, city: p.city, opener: p.text });
          fresh.sent[p.digits] = { at: Date.now(), company: p.company, sector: p.sector, city: p.city, leadId: p.leadId, opener: p.text };
          saveOutreach(this.id, fresh);
          this.trackLead(jid, p.digits, { status: "answered", reason: "פנייה יזומה ממערכת הלידים", source: { kind: "outreach", label: `פנייה יזומה · ${p.company}` } });
          console.log(`[${this.id}] 📤 פנייה יזומה נשלחה ל…${p.digits.slice(-3)} (${p.sector || "עסק"})`);
          ok++;
        } catch (e) { console.error(`[${this.id}] פנייה ל…${p.digits.slice(-3)} נכשלה: ${e.message}`); }
      }
      try { await this.send(reportTo, { text: `נשלחו ${ok} פניות לעסקים מתוך ${batch.length}. מי שעונה — הבוט ממשיך איתו לדמו, ומי שכותב "הסר" לא יקבל עוד הודעות.` }); } catch { /* ignore */ }
    })().catch(() => {});
    return `מאושר. שולחת ${batch.length} פניות, אחת-אחת בהפרש של כמה דקות (כדי שוואטסאפ לא יחסום את המספר). אעדכן כאן בסוף.`;
  }

  ownerSystem() {
    const t = this.tenant, kety = String(process.env.OWNER_NUMBER || "972543032349").replace(/\D/g, "");
    return t?.adminOwned || t?.ownerNumber === kety ? OWNER_SYSTEM : ownerSystemFor(t?.profile?.businessName || t?.name);
  }
  hasBookingLink(text) {
    const link = this.tenant?.profile?.kind === "business" ? this.tenant?.profile?.bookingLink : "calendly.com";
    return !!link && String(text || "").includes(link);
  }
  scheduleNudge(key, { jid, replyJid, phoneDigits }) {
    if (this.followups.has("done:" + key) || [...this.followups.values()].some(f => f.type !== "nudge" && (f.jid === jid || f.replyJid === replyJid))) return;
    this.followups.set(key, { type: "nudge", jid, replyJid, phoneDigits, dueAt: Date.now() + NUDGE_MS });
    saveFollowups(this.id, this.followups);
  }
  cancelFollowup(...keys) {
    let changed = false;
    for (const [k, f] of this.followups) {
      if (keys.some(x => x && (x === k || x === f.jid || x === f.replyJid))) { this.followups.delete(k); changed = true; }
    }
    if (changed) saveFollowups(this.id, this.followups);
  }
  /** שולח תזכורות שהגיע זמנן — עד 3 בכל סבב, ברווח של דקה, רק בשעות סבירות. */
  async runFollowups(now = Date.now(), { anyHour = false, gapMs = 60000 } = {}) {
    if (blockReason(this.tenant)) return; // מנוי שבוטל או הסתיים: גם תזכורות מתוזמנות לא יוצאות
    if (!this.sock || this.state.status !== "connected" || !this.tenant?.settings?.active) return 0;
    if (!anyHour && !goodHour(now)) return 0;
    let n = 0;
    for (const [key, f] of [...this.followups]) {
      if (key.startsWith("done:") || f.dueAt > now || n >= 3) continue;
      this.followups.delete(key);
      saveFollowups(this.id, this.followups);
      const why = this.gateReason({ jid: f.jid, replyJid: f.replyJid, phoneDigits: f.phoneDigits });
      const tail = String(f.phoneDigits || key).replace(/@.*/, "").slice(-3);
      if (why) { console.log(`[${this.id}] תזכורת ל…${tail} בוטלה: ${why}`); continue; }
      if (n) await new Promise(r => setTimeout(r, gapMs));
      try {
        const nudge = f.type === "nudge";
        await this.safeSend(f.replyJid, f.jid, { text: nudge ? nudgeText(this.tenant.profile) : followupText(this.tenant.profile) });
        this.brain.markInvited(key);
        if (nudge) { this.followups.set("done:" + key, { type: "done", dueAt: 8.64e15 }); saveFollowups(this.id, this.followups); }
        this.trackLead(key, f.phoneDigits || key.split("@")[0], { status: "answered", reason: nudge ? "לא ענו שעה — נשלחה הצעה לשיחת היכרות" : "נשלחה תזכורת אחרי שבוע" });
        console.log(`[${this.id}] ⏰ נשלחה ${nudge ? "הצעה לשיחת היכרות (שעה בלי מענה)" : "תזכורת אחרי שבוע"} ל…${tail}`);
        n++;
      } catch (e) { console.error(`[${this.id}] תזכורת ל…${tail} נכשלה: ${e.message}`); }
    }
    return n;
  }

  /** הודעת המשך חד-פעמית לפונים מהימים האחרונים שקיבלו רק הודעה אוטומטית (ראו catchup.js). */
  async runCatchup(days = 3, { gapMs = [25000, 45000], max = 40 } = {}) {
    if (!this.sock || this.state.status !== "connected") { console.log(`[${this.id}] הודעות המשך: החיבור לא מחובר — לא נשלח`); return 0; }
    const digitsOf = (j) => j?.endsWith("@s.whatsapp.net") ? j.split("@")[0].split(":")[0] : null;
    const targets = pickCatchupTargets(loadRecent(this.id), {
      days, autoTexts: this.autoTexts,
      isBlocked: (jid, alt) => {
        const replyJid = alt || jid;
        const why = this.gateReason({ jid, replyJid, phoneDigits: digitsOf(alt) || digitsOf(jid) });
        return !!why;
      }
    }).slice(0, max);
    console.log(`[${this.id}] הודעות המשך: ${targets.length} פונים מ-${days} הימים האחרונים שקיבלו רק הודעה אוטומטית`);
    let n = 0;
    for (const t of targets) {
      const replyJid = t.alt || t.jid;
      const tail = (digitsOf(t.alt) || digitsOf(t.jid) || t.jid).slice(-3);
      try {
        const text = await this.brain.writeFollowup(replyJid, t.ins);
        if (!text) continue;
        if (n) await new Promise(r => setTimeout(r, gapMs[0] + Math.random() * (gapMs[1] - gapMs[0])));
        await this.safeSend(replyJid, t.jid, { text });
        this.trackLead(replyJid, digitsOf(t.alt) || digitsOf(t.jid) || t.jid, { status: "answered", reason: "נשלחה הודעת המשך (לא קיבל/ה מענה)" });
        console.log(`[${this.id}] ✉️ הודעת המשך נשלחה ל…${tail} (${text.length} תווים)`);
        n++;
      } catch (e) { console.error(`[${this.id}] הודעת המשך ל…${tail} נכשלה: ${e.message}`); }
    }
    try {
      if (this.state.me) await this.send(`${this.state.me}@s.whatsapp.net`, { text: `CureBot: נשלחו ${n} הודעות המשך לפונים מ-${days} הימים האחרונים שקיבלו רק הודעה אוטומטית. אם יענו — הבוט ממשיך איתם.` });
    } catch { /* ignore */ }
    return n;
  }

  /** האם מותר לענות לפונה הזה עכשיו? (חסימה, מושהה, איש קשר שמור, שיחה שנלקחה ידנית) */
  gate(args) { return !this.gateReason(args); }

  /** "החזר את הבוט לשיחה" — מבטל יציאה ידנית / עצירת הצפה בשיחה אחת. */
  resumeChat(key) {
    if (!key) return false;
    this.brain.pause(key, 0);
    this.cooldown.delete(key);
    const l = this.leads.get(key);
    if (l) { l.status = "waiting"; l.reason = undefined; }
    console.log(`[${this.id}] הבוט חזר לשיחה …${String(key).split("@")[0].slice(-3)}`);
    return true;
  }
  /** מחזיר את הסיבה שלא עונים (מחרוזת), או "" אם מותר לענות. */
  gateReason({ jid, replyJid, phoneDigits }) {
    const tenant = this.tenant;
    if (!tenant) return "אין חיבור";
    if (tenant.approved === false) return "החשבון ממתין לאישור מנהלת המערכת";
    if (phoneDigits && BLOCKLIST.has(phoneDigits)) return "המספר ברשימת החסימה (BLOCKLIST)";
    if (phoneDigits && !ALLOWLIST.has(phoneDigits) && BLOCK_PREFIXES.some(p => phoneDigits.startsWith(p))) return `מספר שמתחיל ב-+${BLOCK_PREFIXES.find(p => phoneDigits.startsWith(p))} — סוכן/אוטומציה, לא עונים`;
    if (!tenant.settings?.active) return "המענה האוטומטי כבוי";
    if (this.brain.isGloballyPaused()) return "הסוכן מושהה";
    const allowed = phoneDigits && ALLOWLIST.has(phoneDigits);
    const onlyNew = tenant.settings?.onlyNonContacts !== false;
    if (!allowed && onlyNew && (this.savedContacts.has(jid) || this.savedContacts.has(replyJid))) return "איש קשר שמור (המתג 'רק פניות חדשות')";
    if ((this.cooldown.get(replyJid) || 0) > Date.now()) return COOLDOWN_REASON;
    if (this.brain.isPaused(replyJid) || this.brain.isPaused(jid)) return MANUAL_REASON;
    return "";
  }

  view() {
    const fresh = (at) => Date.now() - at < 48 * 3600 * 1000;
    const leads = [...this.leads.values()].filter(l => fresh(l.lastAt)).map(l => l.talk ? { ...l, talk: l.talk.filter(m => fresh(m.at)) } : l).sort((a, b) => b.lastAt - a.lastAt).slice(0, 25);
    return { ...this.state, ...this.brain.recentActivity(), leads };
  }
}

// ── מנהל כל החיבורים ──
const sessions = new Map();
/** השרת קובע כאן איך נשלחת ללקוח ההודעה שהמספר שלו מחובר (ממספר המערכת). */
export const onFirstLink = { send: null };
export function getSession(id) { return sessions.get(id) || null; }
const local = (n) => String(n || "").replace(/^972/, "0").replace(/^(\d{3})(\d+)$/, "$1-$2");
const linkedMark = (id) => path.join(path.dirname(authDirOf(id)), "_was_linked");
export async function startSession(id) {
  let s = sessions.get(id);
  if (!s && !fs.existsSync(linkedMark(id))) holdTrial(id);
  if (!s) { s = new WaSession(id); sessions.set(id, s); }
  await s.start();
  return s;
}
export async function dropSession(id) {
  const s = sessions.get(id);
  if (!s) return;
  try { await s.sock?.logout(); } catch { /* ignore */ }
  await s.stop();
  sessions.delete(id);
}

/** "<מהמספר>|<למספר>|<טקסט>" → { from, to, body } (מספרים בפורמט 972…). */
export function parseOwnerSend(raw) {
  const [a, b, ...rest] = String(raw || "").split("|");
  const from = String(a || "").replace(/\D/g, ""), t = String(b || "").replace(/\D/g, ""), body = rest.join("|").trim();
  const to = t.startsWith("972") ? t : t ? "972" + t.replace(/^0/, "") : "";
  return from && to && body ? { from, to, body } : null;
}
/** טקסט ההצעה + שורת תוקף של 14 יום (תאריך בשעון ישראל). */
export function offerText(body, now = new Date(), days = 14) {
  const until = new Date(now.getTime() + days * 86400000);
  const d = until.toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric" }).replace(/\//g, ".");
  return `${body}\n\nההצעה בתוקף ${days} יום, עד ${d}.`;
}
/** כמה מילישניות עד שעה סבירה לשליחה (8:00-21:00 שעון ישראל). 0 אם כבר עכשיו. */
export function msUntilDaytime(now = new Date()) {
  const h = Number(now.toLocaleString("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", hour12: false }));
  const m = Number(now.toLocaleString("en-GB", { timeZone: "Asia/Jerusalem", minute: "2-digit" }));
  if (h >= 8 && h < 21) return 0;
  const hoursLeft = h >= 21 ? 24 - h + 8 : 8 - h;
  return (hoursLeft * 60 - m) * 60000;
}
