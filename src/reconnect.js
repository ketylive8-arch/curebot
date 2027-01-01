// ============================================================
//  קישור חיבור-מחדש חד-פעמי: RECONNECT="<סוד>|<מזהה חיבור>" במשתני הסביבה.
//  /reconnect/<סוד> מכניס ישר למסך החיבור של אותו מספר (כבעלת החיבור), כדי לסרוק או להקליד קוד.
//  עובד פעם אחת בלבד, ועד 48 שעות מהרגע שהשרת ראה את הערך לראשונה. אחר כך — לא עובד.
// ============================================================
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const VALID_MS = 48 * 3600 * 1000;
const hash = (s) => crypto.createHash("sha256").update(String(s)).digest("hex");

/** מחזיר את מזהה החיבור אם הסוד נכון ועוד לא נוצל; אחרת null. מסמן כנוצל. */
export function redeemReconnect(key, { env = process.env.RECONNECT, dir, now = Date.now() } = {}) {
  const [secret, id] = String(env || "").split("|").map(x => x.trim());
  if (!secret || secret.length < 24 || !/^[a-f0-9]{10}$/.test(id || "")) return null;
  const a = Buffer.from(hash(key)), b = Buffer.from(hash(secret));
  if (!crypto.timingSafeEqual(a, b)) return null;
  const file = path.join(dir, "_reconnect.json");
  let rec = {}; try { rec = JSON.parse(fs.readFileSync(file, "utf8")); } catch { /* first time */ }
  const sig = hash(env);
  if (rec.sig !== sig) rec = { sig, first: now, used: false };
  if (rec.used || now - rec.first > VALID_MS) return null;
  rec.used = true;
  fs.writeFileSync(file, JSON.stringify(rec));
  return id;
}

/** כדי שחלון 48 השעות יתחיל כשהשרת עולה עם הערך, ולא רק בכניסה הראשונה. */
export function noteReconnect({ env = process.env.RECONNECT, dir, now = Date.now() } = {}) {
  if (!env) return;
  const file = path.join(dir, "_reconnect.json"), sig = hash(env);
  let rec = {}; try { rec = JSON.parse(fs.readFileSync(file, "utf8")); } catch { /* first time */ }
  if (rec.sig !== sig) fs.writeFileSync(file, JSON.stringify({ sig, first: now, used: false }));
}
