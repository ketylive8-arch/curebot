// ============================================================
//  הודעת המשך חד-פעמית לפונים שלא קיבלו מענה (רק לחיבור שמוגדר, למשל שגב מרקטינג).
//  1. כל ההודעות של הימים האחרונים שוואטסאפ שולח לשרת בזמן הקישור (history sync) נשמרות
//     בקובץ קטן לכל חיבור: לכל צ'אט — מה הפונה כתב ומה יצא מהטלפון.
//  2. בשעה שנקבעה (CATCHUP="<id>|<ISO time>|<days>") הבוט עובר על הצ'אטים: מי שכתב ב-X הימים
//     האחרונים, לא שמור באנשי הקשר, לא חסום, ולא קיבל תשובה אישית (רק הודעה אוטומטית או כלום) —
//     מקבל הודעה אחת, ש-Claude כותב לפי מה שהוא עצמו כתב ולפי פרטי העסק. בין הודעה להודעה 25-45 שניות.
//  3. ההודעה והשיחה נכנסות לזיכרון הבוט, כך שאם הפונה עונה — הבוט ממשיך משם בטבעיות.
// ============================================================
import fs from "fs";
import path from "path";
import { authDirOf } from "./tenants.js";

const fileOf = (id) => path.join(path.dirname(authDirOf(id)), "_recent_chats.json");
const textOf = (msg) => {
  const m = msg?.ephemeralMessage?.message || msg?.viewOnceMessage?.message || msg || {};
  return String(m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || "").trim();
};

export function loadRecent(id) { try { return JSON.parse(fs.readFileSync(fileOf(id), "utf8")); } catch { return {}; } }
export function dropRecent(id) { try { fs.rmSync(fileOf(id), { force: true }); } catch { /* ignore */ } }
function saveRecent(id, data) {
  try { fs.mkdirSync(path.dirname(fileOf(id)), { recursive: true }); fs.writeFileSync(fileOf(id), JSON.stringify(data)); } catch { /* ignore */ }
}

/** שומר הודעות פרטיות מהימים האחרונים (מ-history sync או מהודעות חיות). מחזיר כמה צ'אטים נוספו/עודכנו. */
export function captureMessages(id, messages, days = 4) {
  const since = Date.now() - days * 86400000;
  const data = loadRecent(id);
  let touched = 0;
  for (const m of messages || []) {
    const jid = m?.key?.remoteJid;
    if (!jid || !/@(s\.whatsapp\.net|lid)$/.test(jid)) continue;
    const at = Number(m.messageTimestamp?.low ?? m.messageTimestamp ?? 0) * 1000;
    if (!at || at < since) continue;
    const text = textOf(m.message);
    const kinds = Object.keys(m.message || {}).filter(k => k !== "messageContextInfo");
    if (!text && !kinds.some(k => /audio|image|video|document|sticker/i.test(k))) continue; // הודעות מערכת
    const c = data[jid] || (data[jid] = { alt: null, msgs: [] });
    const alt = [m.key.remoteJidAlt, m.key.senderPn].find(x => typeof x === "string" && x.endsWith("@s.whatsapp.net"));
    if (alt) c.alt = alt;
    if (c.msgs.some(x => x.id === m.key.id)) continue;
    c.msgs.push({ id: m.key.id, me: !!m.key.fromMe, at, text: text.slice(0, 500) || "[מדיה]" });
    c.msgs.sort((a, b) => a.at - b.at);
    if (c.msgs.length > 12) c.msgs = c.msgs.slice(-12);
    touched++;
  }
  // ניקוי צ'אטים ישנים
  for (const [k, c] of Object.entries(data)) if (!c.msgs.some(x => x.at >= since)) delete data[k];
  if (touched) saveRecent(id, data);
  return touched;
}

/**
 * מי צריך הודעת המשך: כתב/ה בימים האחרונים, ומה שיצא מהטלפון אחרי זה הוא רק הודעה אוטומטית (או כלום).
 * הודעה אוטומטית = אותו נוסח בכמה צ'אטים, נוסח שכבר זוהה כאוטומטי, או יצאה תוך 15 שניות מהודעת הפונה.
 */
export function pickCatchupTargets(data, { days = 3, autoTexts = new Set(), isBlocked = () => false, now = Date.now() } = {}) {
  const since = now - days * 86400000;
  const fromMeCount = new Map();
  for (const c of Object.values(data)) for (const x of c.msgs) if (x.me && x.text.length >= 12) fromMeCount.set(x.text, (fromMeCount.get(x.text) || 0) + 1);
  const out = [];
  for (const [jid, c] of Object.entries(data)) {
    const ins = c.msgs.filter(x => !x.me);
    if (!ins.length || ins.at(-1).at < since) continue;
    if (isBlocked(jid, c.alt)) continue;
    const human = c.msgs.filter(x => x.me).some(x => {
      const prevIn = ins.filter(i => i.at <= x.at + 2000).at(-1);
      const auto = autoTexts.has(x.text.slice(0, 200)) || (fromMeCount.get(x.text) || 0) >= 2 || (prevIn && x.at - prevIn.at < 15000);
      return !auto;
    });
    if (human) continue;
    out.push({ jid, alt: c.alt, ins: ins.map(x => x.text).slice(-4) });
  }
  return out;
}

/** CATCHUP="<tenantId>|<ISO time>|<days>" → { id, at, days } או null */
export function parseCatchup(v = process.env.CATCHUP) {
  const [id, iso, days] = String(v || "").split("|").map(s => s.trim());
  const at = Date.parse(iso || "");
  if (!/^[a-f0-9]{10}$/.test(id || "") || !at) return null;
  return { id, at, days: Math.max(1, Math.min(7, Number(days) || 3)) };
}

export const catchupDoneFile = (id, at) => path.join(path.dirname(authDirOf(id)), `_catchup_${at}.done`);
