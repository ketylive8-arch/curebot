// ============================================================
//  לוג בלי מידע אישי (PII): אף פעם לא תוכן הודעה, שם או מספר טלפון מלא.
//  מספר טלפון → 3 ספרות אחרונות; אימייל, טוקנים ומספרים ארוכים → מוסתרים.
//  כל שורה היא JSON אחד (נוח לחיפוש ב-CloudWatch ולמסנני מטריקות).
// ============================================================
const DROP = new Set(["text", "body", "message", "messages", "caption", "name", "profile", "contacts", "content", "transcript", "token", "authorization", "secret"]);
const PHONE = /\+?\d[\d\s-]{7,}\d/g;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/g;
const BEARER = /\b(Bearer\s+)?[A-Za-z0-9_\-]{24,}\b/g;

export const tail = (phone) => (phone ? "…" + String(phone).replace(/\D/g, "").slice(-3) : "?");

export function scrub(value, depth = 0) {
  if (depth > 4) return "[deep]";
  if (typeof value === "string") {
    return value.replace(EMAIL, "[email]").replace(PHONE, (m) => tail(m)).replace(BEARER, "[redacted]").slice(0, 300);
  }
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => scrub(v, depth + 1));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (DROP.has(k.toLowerCase())) { out[k] = "[dropped]"; continue; }
      out[k] = /phone|wa_?id|from|to|recipient/i.test(k) ? tail(v) : scrub(v, depth + 1);
    }
    return out;
  }
  return value;
}

export function log(event, fields = {}) {
  process.stdout.write(JSON.stringify({ t: new Date().toISOString(), event, ...scrub(fields) }) + "\n");
}
