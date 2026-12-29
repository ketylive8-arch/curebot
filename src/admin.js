// הכניסה לניהול: קוד גישה + קוד חד-פעמי לוואטסאפ. נשמרים כאן הקוד האישי (מגובב), הכניסות האחרונות וניתוק כל המכשירים.
import crypto from "node:crypto"; import fs from "node:fs"; import path from "node:path";
import { DATA_DIR } from "./tenants.js";
const FILE = path.join(DATA_DIR, "admin.json"), LIFE = 10 * 60 * 1000, TRIES = 5;
let box = { v: 0, logins: [] };
// קובץ פגום לא מוחק בשקט את ההגנה: השרת לא עולה, ורואים את זה ביומן.
if (fs.existsSync(FILE)) box = { ...box, ...JSON.parse(fs.readFileSync(FILE, "utf8")) };
const keep = () => { fs.writeFileSync(FILE + ".tmp", JSON.stringify(box), { mode: 0o600 }); fs.renameSync(FILE + ".tmp", FILE); };

/** מספר הדור של הכניסות. העלאה שלו מנתקת את כל המכשירים. */
export const adminVersion = () => box.v;
export function signOutAll() { box.v++; keep(); }

export const hasPin = () => !!box.pin;
const hash = (code, salt) => crypto.scryptSync(String(code), salt, 32);
export const pinOk = (code) => !!box.pin && crypto.timingSafeEqual(hash(String(code || "").trim(), box.pin.salt), Buffer.from(box.pin.hash, "hex"));
/** מחזיר הודעת שגיאה, או "" כשנשמר. */
export function setPin(code) {
  const c = String(code || "").trim();
  if (c.length < 6 || c.length > 60) return "הקוד צריך להיות באורך 6 תווים לפחות";
  if (new Set(c).size < 4 || "01234567890".includes(c) || "09876543210".includes(c)) return "הקוד קל מדי לניחוש. בחרו קוד אחר";
  const salt = crypto.randomBytes(16).toString("hex");
  box.pin = { salt, hash: hash(c, salt).toString("hex") }; keep();
  return "";
}

// מי שעבר שלב אחד מקבל מזהה זמני לשלב השני. step: "phone" מחכה לקוד מהוואטסאפ, "pin" מחכה לקוד האישי.
const pending = new Map();
export function begin(step, now = Date.now()) {
  for (const [k, p] of pending) if (now > p.until) pending.delete(k);
  if (pending.size > 50) pending.delete(pending.keys().next().value);
  const id = crypto.randomBytes(24).toString("hex");
  pending.set(id, { step, until: now + LIFE, tries: 0 });
  return id;
}
/** בודק את השלב השני. מצליח פעם אחת, ועד חמישה ניסיונות. */
export function finish(id, check, now = Date.now()) {
  const p = pending.get(String(id || ""));
  if (!p || now > p.until || p.tries >= TRIES) return false;
  p.tries++;
  if (!check(p.step)) return false;
  pending.delete(id);
  return true;
}

export const deviceOf = (ua) => { const s = String(ua || ""); return /iPhone/.test(s) ? "אייפון" : /iPad/.test(s) ? "אייפד" : /Android/.test(s) ? "אנדרואיד" : /Windows/.test(s) ? "מחשב Windows" : /Macintosh/.test(s) ? "מחשב Mac" : "מכשיר לא מזוהה"; };
export function noteLogin(device, way, now = Date.now()) { box.logins = [{ at: now, device, way }, ...box.logins].slice(0, 10); keep(); }
export const adminState = () => ({ pin: hasPin(), logins: box.logins });
