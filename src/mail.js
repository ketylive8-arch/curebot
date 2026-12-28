// גיבוי במייל להודעות השירות ולקוד הכניסה, דרך Resend. כבוי עד שמזינים RESEND_API_KEY ו-MAIL_FROM ב-Render.
const API = /^http:\/\/127\.0\.0\.1:\d+$/.test(process.env.MAIL_API || "") ? process.env.MAIL_API : "https://api.resend.com"; // כתובת אחרת רק לבדיקות
const KEY = process.env.RESEND_API_KEY || "", FROM = process.env.MAIL_FROM || "";
export const SUPPORT = "segevmkg@gmail.com";
export const mailOk = (x) => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(String(x || "")) && String(x).length <= 120;
export const MAIL_ON = !!KEY && mailOk(FROM.match(/<([^<>]+)>$/)?.[1] || FROM);
/** שולח מייל פשוט. מחזיר אם השירות קיבל אותו. הכתובת עצמה לא נרשמת ביומן. */
export async function sendMail(to, subject, text) {
  if (!MAIL_ON || !mailOk(to)) return false;
  try {
    const r = await fetch(`${API}/emails`, { method: "POST", signal: AbortSignal.timeout(10_000), headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [to], reply_to: SUPPORT, subject: String(subject).replace(/\s+/g, " ").slice(0, 150), text }) });
    if (!r.ok) console.error(`[mail] השליחה נכשלה (${r.status})`);
    return r.ok;
  } catch (e) { console.error("[mail] אין תשובה:", e.name); return false; }
}
