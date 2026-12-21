// ============================================================
//  מצב קליניקה: קטי כותבת/מקליטה לבוט "אני בקליניקה" → כל מי שכותב בפרטי (כולל אנשי קשר)
//  מקבל פעם אחת "לא זמינה, אחזור אליך". "חזרתי" מחזיר לרגיל. נכבה לבד אחרי 3 שעות.
//  נשמר בדיסק, כדי שהפעלה מחדש של השרת לא תאבד את המצב.
// ============================================================
import fs from "fs";
import path from "path";
import { DATA_DIR } from "./tenants.js";

const FILE = path.join(DATA_DIR, "clinic.json");
const DURATION_MS = () => Number(process.env.CLINIC_MS ?? 3 * 3600 * 1000);

export const CLINIC_REPLY = "היי, כרגע אני בקליניקה ולא זמינה. אחזור אליך ברגע שאתפנה.";
export const CLINIC_CRISIS_LINE = "אם זה דחוף או קשה מאוד ברגע זה, ער\"ן זמינים 24/7 בטלפון 1201.";
export const CRISIS_RE = /אובדנ|לפגוע בעצמי|לא רוצה לחיות|להתאבד|אתאבד|פגיעה עצמית|לשים סוף|אין טעם לחיות|רוצה למות/;

// כל ההודעה היא הפקודה (לא משפט שרק מזכיר קליניקה); נקודה/פסיק מתמלול קולי לא מפריעים
const ON_RE = /^(אני )?(עכשיו )?(נכנסת )?(ב|ל)קליניקה( עכשיו)?$|^מצב קליניקה$/;
const OFF_RE = /^(אני )?(חזרתי|יצאתי|סיימתי)( מהקליניקה| בקליניקה)?$|^(ביטול|כיבוי) מצב קליניקה$/;

export function clinicCommand(text) {
  const t = String(text || "").replace(/[.,!?"'״]/g, " ").replace(/\s+/g, " ").trim().replace(/^(תעדכן|תעדכני) ש/, "");
  return ON_RE.test(t) ? "on" : OFF_RE.test(t) ? "off" : null;
}

function load() { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return {}; } }
function save(state) {
  fs.writeFileSync(FILE + ".tmp", JSON.stringify(state));
  fs.renameSync(FILE + ".tmp", FILE);
}

export function clinicOn(ids) {
  const s = load();
  for (const id of ids) s[id] = { until: Date.now() + DURATION_MS(), told: s[id]?.until > Date.now() ? s[id].told : {} };
  save(s);
}

/** מכבה ומחזיר את מי שקיבלו את ההודעה בזמן הזה. */
export function clinicOff(ids) {
  const s = load();
  const told = [];
  for (const id of ids) { told.push(...Object.values(s[id]?.told || {})); delete s[id]; }
  save(s);
  return told;
}

export function clinicState(id) {
  const c = load()[id];
  return c && c.until > Date.now() ? c : null;
}

export function clinicMarkTold(id, key, who) {
  const s = load();
  if (!s[id]) return;
  s[id].told[key] ||= who;
  save(s);
}
