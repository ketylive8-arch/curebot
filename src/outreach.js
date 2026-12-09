// ============================================================
//  גשר בין מערכת הלידים (B2B, segev-mkg-leads) לבוט הוואטסאפ של שגב מרקטינג.
//  1. מושך מהמערכת עסקים בסטטוס "חדש" (עוד לא פנו אליהם) שיש להם טלפון נייד.
//  2. Claude כותב לכל עסק הודעת פתיחה אישית וקצרה (לפי התחום והעיר), עם אפשרות הסרה.
//  3. שום דבר לא נשלח בלי אישור: קטי מקבלת תצוגה ב"הודעה לעצמי" וכותבת "אשר פנייה".
//  4. שליחה אחת-אחת, בהפרש של כמה דקות, עד מגבלה יומית — כדי לא לסכן את המספר.
//  5. מי שעונה — הבוט ממשיך איתו (דמו / שיחת התאמה). מי שכותב "הסר" — לא פונים אליו יותר.
// ============================================================
import fs from "fs";
import path from "path";
import { authDirOf } from "./tenants.js";

export const OUTREACH_TENANT = process.env.OUTREACH_TENANT || "";
const API = (process.env.B2B_API || "https://segev-mkg-leads.onrender.com").replace(/\/$/, "");
export const DAILY_CAP = Number(process.env.OUTREACH_DAILY || 15);
export const OPTOUT_RE = /^\s*(הסר|הסירו|להסיר|הסרה|תסירו|תוריד|stop|unsubscribe|לא מעוני|לא רלוונטי)/i;

const fileOf = (id) => path.join(path.dirname(authDirOf(id)), "_outreach.json");
export function loadOutreach(id) {
  try { const d = JSON.parse(fs.readFileSync(fileOf(id), "utf8")); return { sent: {}, optout: {}, pending: [], ...d }; }
  catch { return { sent: {}, optout: {}, pending: [] }; }
}
export function saveOutreach(id, d) {
  try { fs.mkdirSync(path.dirname(fileOf(id)), { recursive: true }); fs.writeFileSync(fileOf(id), JSON.stringify(d)); } catch { /* ignore */ }
}

/** נייד ישראלי בלבד (05x) → 9725xxxxxxxx. טלפון קווי / חו"ל — null (אין וואטסאפ בדרך כלל). */
export function mobileOf(phone) {
  let d = String(phone || "").replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "972" + d.slice(1);
  return /^9725\d{8}$/.test(d) ? d : null;
}

/** עסקים מהמערכת שעוד לא פנו אליהם ויש להם נייד. */
export async function fetchB2BLeads() {
  const email = process.env.B2B_EMAIL, password = process.env.B2B_PASSWORD;
  if (!email || !password) throw new Error("אין פרטי כניסה למערכת הלידים (B2B_EMAIL / B2B_PASSWORD)");
  const lr = await fetch(API + "/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
  const lj = await lr.json().catch(() => ({}));
  if (!lj.token) throw new Error(`הכניסה למערכת הלידים נכשלה (${lr.status})`);
  const r = await fetch(API + "/api/leads?status=new", { headers: { Authorization: "Bearer " + lj.token } });
  const j = await r.json().catch(() => ({}));
  return Array.isArray(j.leads) ? j.leads : [];
}

/** בוחר עד n עסקים: נייד, לא פנו אליו, לא ביקש הסרה, לא חסום / איש קשר שמור, ולא אותו מספר פעמיים. */
export function pickOutreach(leads, state, { n = 10, isBlocked = () => false } = {}) {
  const out = [], seen = new Set();
  for (const l of leads) {
    const d = mobileOf(l.phone);
    if (!d || seen.has(d) || state.sent[d] || state.optout[d] || isBlocked(d)) continue;
    seen.add(d);
    out.push({ digits: d, company: String(l.company || "").slice(0, 80), sector: String(l.sector || "").slice(0, 60), city: String(l.city || "").slice(0, 40), leadId: l.id });
    if (out.length >= n) break;
  }
  return out;
}

/** כמה נשלח היום (לפי שעון ישראל) — למגבלה היומית. */
export function sentToday(state, now = Date.now()) {
  const day = (t) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });
  const today = day(now);
  return Object.values(state.sent).filter(s => day(s.at) === today).length;
}
