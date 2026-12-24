// קוד כניסה חד-פעמי שנשלח לוואטסאפ של מי שנרשם. נשמר בזיכרון בלבד, תקף 10 דקות ולחמישה ניסיונות.
import crypto from "node:crypto";
const LIFE = 10 * 60 * 1000, HOUR = 3600 * 1000, TRIES = 5, PER_HOUR = 5, WAIT = 60 * 1000;
const codes = new Map(), sent = new Map();

/** מותר לשלוח עוד קוד למפתח הזה (מספר או כתובת רשת)? */
export function mayIssue(phone, ip, now = Date.now()) {
  for (const [k, v] of sent) if (!v.some(t => now - t < HOUR)) sent.delete(k);
  for (const [k, v] of codes) if (now > v.until) codes.delete(k);
  const p = (sent.get("p" + phone) || []).filter(t => now - t < HOUR), i = (sent.get("i" + ip) || []).filter(t => now - t < HOUR);
  return p.length < PER_HOUR && i.length < PER_HOUR * 2 && now - (p.at(-1) || 0) >= WAIT;
}
export function issue(phone, ip, who, now = Date.now()) {
  const code = String(crypto.randomInt(100000, 1000000));
  codes.set(phone, { code, who, until: now + LIFE, tries: 0 });
  for (const k of ["p" + phone, "i" + ip]) sent.set(k, [...(sent.get(k) || []).filter(t => now - t < HOUR), now]);
  return code;
}
export const revoke = (phone) => codes.delete(phone);
/** מחזיר למי הקוד שייך, פעם אחת בלבד. */
export function redeem(phone, code, now = Date.now()) {
  const c = codes.get(phone);
  if (!c || now > c.until || c.tries >= TRIES) return null;
  c.tries++;
  const a = Buffer.from(String(code || "").replace(/\D/g, "")), b = Buffer.from(c.code);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  codes.delete(phone);
  return c.who;
}
