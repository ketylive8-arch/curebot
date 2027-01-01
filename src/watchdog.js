// ============================================================
//  שומר החיבורים: כל 5 דקות בודק שכל מספר שנרשם למערכת מחובר לוואטסאפ ועונה.
//  מספר שהיה מחובר ונפל ליותר מ-10 דקות (או שנותק מהטלפון ומחכה לסריקה מחדש) —
//  נשלחת התראה לקטי ולמספר ההתראות של אותו חיבור. כשהוא חוזר — הודעה שחזר.
//  נפילות של שניות (קורה כמה פעמים ביום, החיבור חוזר לבד) לא מתריעות.
// ============================================================
import { listTenants, getTenant } from "./tenants.js";
import { getSession } from "./session.js";
import { ownerJid, pickSession } from "./notify.js";
import fs from "fs";
import path from "path";
import { authDirOf } from "./tenants.js";
const wasLinked = (id) => { try { return fs.existsSync(path.join(path.dirname(authDirOf(id)), "_was_linked")); } catch { return false; } };

const CHECK_MS = Number(process.env.WATCHDOG_MS || 5 * 60 * 1000);
// הוראת קטי מ-1.1.2027: "אל תשלח לי כל פעם מחובר או לא מחובר". לכן: הודעה אחת בלבד לכל נפילה,
// רק אחרי שעה שלמה בלי חיבור, בלי תזכורות חוזרות ובלי הודעת "חזר לעבוד".
const DOWN_MS = Number(process.env.WATCHDOG_DOWN_MS || 60 * 60 * 1000);
const phone = (d) => (d ? "0" + String(d).replace(/^972/, "") : "");

/** גיבוי כשאי אפשר לשלוח בוואטסאפ. השרת מחבר לכאן את המייל. */
export const backup = { kety: async () => {}, customer: async () => {} };

/** שולח התראה מחיבור מחובר כלשהו. אם רק החיבור של קטי מחובר — לצ'אט "אני" שלה. */
async function alert(to, text) {
  const s = pickSession() || listTenants().map(t => getSession(t.id)).find(x => x?.sock && x.state.status === "connected");
  if (!s) { console.error("[watchdog] אין אף חיבור מחובר לשליחת התראה:", text.split("\n")[0]); return false; }
  try { await s.send(to, { text }); return true; }
  catch (e) { console.error("[watchdog] שליחת התראה נכשלה:", e.message); return false; }
}

export function checkAll(now = Date.now(), sessionOf = getSession) {
  const out = [];
  for (const t of listTenants()) {
    const s = sessionOf(t.id);
    if (!s || s.stopped) continue;
    const up = s.state.status === "connected";
    const num = s.state.me || t.ownerNumber;
    const label = `${t.name}${num ? ` (${phone(num)})` : ""}`;
    if (up) {
      s.downAlertAt = 0; // חזר לעבוד: בשקט, בלי הודעה
      continue;
    }
    // חיבור חדש שעוד לא נסרק — אין מה להתריע. מספר שהיה מחובר פעם (גם לפני הפעלה מחדש) — כן.
    if (!s.everConnected && !s.loggedOutAt && !wasLinked(t.id)) continue;
    if (!s.downSince || now - s.downSince < DOWN_MS) continue;
    if (s.downAlertAt) continue; // כבר הודענו על הנפילה הזו — לא חוזרים על עצמנו
    s.downAlertAt = now;
    const mins = Math.round((now - s.downSince) / 60000);
    const why = s.state.status === "qr"
      ? "המכשיר נותק מוואטסאפ בטלפון. צריך לסרוק מחדש: וואטסאפ ← מכשירים מקושרים ← קישור מכשיר."
      : "החיבור לא מצליח לחזור. כדאי לבדוק שהטלפון דלוק ומחובר לאינטרנט.";
    out.push({ id: t.id, msg: `⚠️ SMI: החיבור "${label}" לא מחובר כבר ${mins} דקות, והבוט לא עונה בו.\n${why}${listTenants().some(o => o.id !== t.id && sessionOf(o.id)?.state.status === "connected") ? "\nשאר המספרים שמחוברים ממשיכים לענות." : ""}` });
  }
  return out;
}

export function startWatchdog() {
  setInterval(async () => {
    for (const { id, msg } of checkAll()) {
      console.log(`[watchdog] ${msg.split("\n")[0]}`);
      const kety = ownerJid();
      if (!await alert(kety, msg)) await backup.kety(msg);
      const own = getTenant(id)?.ownerNumber;
      if (own && `${own}@s.whatsapp.net` !== kety && !await alert(`${own}@s.whatsapp.net`, msg)) await backup.customer(getTenant(id), msg);
    }
  }, CHECK_MS).unref?.();
}
