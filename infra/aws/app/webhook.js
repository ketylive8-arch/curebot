// ============================================================
//  Webhook של WhatsApp Cloud API: אימות חתימה של Meta לפני כל דבר אחר.
//  Meta חותמת כל POST ב-X-Hub-Signature-256: "sha256=" + HMAC-SHA256(App Secret, גוף הבקשה הגולמי).
//  - מחשבים על ה-bytes הגולמיים (לא על JSON שעבר parse) — אחרת החתימה לא תתאים.
//  - משווים ב-timingSafeEqual (מונע תקיפת תזמון).
//  - בקשה בלי חתימה / חתימה שגויה → 401, לא נוגעים בגוף, ונרשם "webhook_signature_invalid".
//  - הגנה משידור חוזר: מזהה הודעה (wamid) שכבר טופל — מתעלמים ממנו.
// ============================================================
import crypto from "node:crypto";
import { log } from "./log.js";

const MAX_BODY = 256 * 1024;

export function verifySignature(rawBody, header, appSecret) {
  if (!appSecret || typeof header !== "string" || !header.startsWith("sha256=")) return false;
  const got = Buffer.from(header.slice(7), "hex");
  const want = crypto.createHmac("sha256", appSecret).update(rawBody).digest();
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}

/** GET /webhook — הרשמה: Meta שולחת hub.verify_token ומצפה לקבל בחזרה את hub.challenge */
export function handleVerify(query, verifyToken) {
  const ok = query["hub.mode"] === "subscribe" && typeof query["hub.verify_token"] === "string" &&
    verifyToken && query["hub.verify_token"].length === verifyToken.length &&
    crypto.timingSafeEqual(Buffer.from(query["hub.verify_token"]), Buffer.from(verifyToken));
  return ok ? { status: 200, body: String(query["hub.challenge"] || "") } : { status: 403, body: "forbidden" };
}

const seen = new Map(); // wamid → מתי נראה (מתנקה אחרי שעה)
function firstTime(id) {
  const now = Date.now();
  for (const [k, t] of seen) if (now - t > 3600_000) seen.delete(k);
  if (!id || seen.has(id)) return false;
  seen.set(id, now);
  return true;
}

/**
 * POST /webhook. onMessage({ from, id, type, text, timestamp }) נקרא לכל הודעה חדשה.
 * מחזיר מיד 200 אחרי אימות (Meta מנסה שוב אם אין תשובה מהירה); העיבוד ממשיך ברקע.
 */
export function handleEvent(rawBody, headers, appSecret, onMessage) {
  if (rawBody.length > MAX_BODY) { log("webhook_too_large", { bytes: rawBody.length }); return { status: 413 }; }
  if (!verifySignature(rawBody, headers["x-hub-signature-256"], appSecret)) {
    log("webhook_signature_invalid", { hasHeader: Boolean(headers["x-hub-signature-256"]) });
    return { status: 401 };
  }
  let payload;
  try { payload = JSON.parse(rawBody.toString("utf8")); } catch { return { status: 400 }; }
  if (payload?.object !== "whatsapp_business_account") return { status: 200 };
  for (const entry of payload.entry || []) {
    for (const change of entry.changes || []) {
      for (const m of change.value?.messages || []) {
        if (!firstTime(m.id)) { log("webhook_duplicate", { id: m.id?.slice(-8) }); continue; }
        log("message_in", { from: m.from, type: m.type });
        Promise.resolve(onMessage({ from: m.from, id: m.id, type: m.type, text: m.text?.body || "", timestamp: Number(m.timestamp) || 0 }))
          .catch((e) => log("handler_error", { error: e.message }));
      }
    }
  }
  return { status: 200 };
}
